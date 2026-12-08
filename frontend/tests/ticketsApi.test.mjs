/** Tests for the authenticated ticket retrieval contract. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../src/api/apiClient.ts';
import { getMyTickets } from '../src/api/matchingApi.ts';

const token = 'test-token';
const ticket = {
  id: 41,
  claimed_at: '2026-12-08T16:05:00Z',
  event: { id: 9, title: 'Winter Social', venue: 'Mile End', starts_at: '2026-12-10T19:00:00Z' },
};
const json = (value, status = 200) => new Response(JSON.stringify(value), { status });

test('getMyTickets sends JWT and signal and returns ticket records', async (t) => {
  const controller = new AbortController();
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/me/tickets');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.get('Authorization'), `Bearer ${token}`);
    assert.equal(options.signal, controller.signal);
    assert.equal(options.body, undefined);
    return json([ticket]);
  });
  assert.deepEqual(await getMyTickets(token, controller.signal), [ticket]);
  assert.equal(mock.mock.callCount(), 1);
});

test('getMyTickets supports an empty list', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json([]));
  assert.deepEqual(await getMyTickets(token), []);
});

test('getMyTickets rejects a non-array response', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json({ tickets: [ticket] }));
  await assert.rejects(() => getMyTickets(token), (e) => e instanceof ApiError && e.code === 'invalid_response');
});

test('getMyTickets rejects malformed event IDs', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json([{ ...ticket, event: { ...ticket.event, id: '9' } }]));
  await assert.rejects(() => getMyTickets(token), (e) => e instanceof ApiError && e.code === 'invalid_response');
});

test('getMyTickets rejects invalid ticket timestamps', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json([{ ...ticket, claimed_at: 'invalid' }]));
  await assert.rejects(() => getMyTickets(token), (e) => e instanceof ApiError && e.code === 'invalid_response');
});

test('getMyTickets preserves HTTP 401 without retrying', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => json({ error: 'unauthorized', message: 'Log in' }, 401));
  await assert.rejects(() => getMyTickets(token), (e) => e instanceof ApiError && e.status === 401 && e.code === 'unauthorized');
  assert.equal(mock.mock.callCount(), 1);
});
