/** Tests for the confirmed staff-only statistics API contract. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { getAdminStats } from '../src/api/adminApi.ts';
import { ApiError } from '../src/api/apiClient.ts';

const fixture = {
  totals: { events: 1, tickets: 3, optins: 2, looking: 1, groups: 1 },
  events: [{ event_id: 9, title: 'Test event', starts_at: '2026-12-11T15:23:34Z', ticket_count: 3, optin_count: 2, looking_count: 1, group_count: 1 }],
};

test('getAdminStats sends the JWT and returns the confirmed statistics schema', async t => {
  const controller = new AbortController();
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/admin/stats');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.get('Authorization'), 'Bearer test-token');
    assert.equal(options.signal, controller.signal);
    assert.equal(options.body, undefined);
    return Response.json(fixture);
  });
  assert.deepEqual(await getAdminStats('test-token', controller.signal), fixture);
  assert.equal(mock.mock.callCount(), 1);
});

test('getAdminStats accepts zero totals and no events', async t => {
  const empty = { totals: { events: 0, tickets: 0, optins: 0, looking: 0, groups: 0 }, events: [] };
  t.mock.method(globalThis, 'fetch', async () => Response.json(empty));
  assert.deepEqual(await getAdminStats('test-token'), empty);
});

for (const [label, body] of [
  ['missing totals', { events: [] }],
  ['negative count', { ...fixture, totals: { ...fixture.totals, groups: -1 } }],
  ['invalid date', { ...fixture, events: [{ ...fixture.events[0], starts_at: 'invalid' }] }],
  ['non-array events', { ...fixture, events: null }],
  ['string count', { ...fixture, events: [{ ...fixture.events[0], ticket_count: '3' }] }],
]) {
  test(`getAdminStats rejects ${label}`, async t => {
    t.mock.method(globalThis, 'fetch', async () => Response.json(body));
    await assert.rejects(() => getAdminStats('test-token'), error => error instanceof ApiError && error.code === 'invalid_response');
  });
}

for (const [status, code] of [[401, 'unauthorized'], [403, 'forbidden'], [503, 'unavailable']]) {
  test(`getAdminStats preserves HTTP ${status}`, async t => {
    const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ error: code, message: 'Request failed.' }, { status }));
    await assert.rejects(() => getAdminStats('test-token'), error => error instanceof ApiError && error.status === status && error.code === code);
    assert.equal(mock.mock.callCount(), 1);
  });
}
