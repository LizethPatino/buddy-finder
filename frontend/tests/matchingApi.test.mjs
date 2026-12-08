/** Matching transport tests against the implemented PR #24–26 contract. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../src/api/apiClient.ts';
import { getInterests, optIn, getMyGroups, leaveGroup } from '../src/api/matchingApi.ts';

const token = 'test-token';
const group = {
  id: 31,
  event: { id: 12, title: 'Winter Social', venue: 'Mile End', starts_at: '2026-12-10T19:00:00Z', meeting_point: null },
  ready: false,
  members: [{ name: 'Sara', interests: ['music', 'food'], is_me: true }],
};

const json = (value, status = 200) => new Response(JSON.stringify(value), { status });

test('getInterests uses the public API and maps the returned IDs only', async (t) => {
  const controller = new AbortController();
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/interests');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.get('Authorization'), null);
    assert.equal(options.signal, controller.signal);
    return json({ interests: ['food', 'first_year', 'sport', 'new_interest', 'food'] });
  });
  assert.deepEqual(await getInterests(controller.signal), [
    { id: 'food', label: 'Food' }, { id: 'first_year', label: 'First year' },
    { id: 'sport', label: 'Sports' }, { id: 'new_interest', label: 'New interest' },
  ]);
  assert.equal(mock.mock.callCount(), 1);
});

test('getInterests supports an empty list', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json({ interests: [] }));
  assert.deepEqual(await getInterests(), []);
});

test('getInterests rejects a malformed response', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json({ interests: ['music', 42] }));
  await assert.rejects(() => getInterests(), (e) => e instanceof ApiError && e.code === 'invalid_response');
});

test('optIn sends the selected IDs and JWT and returns the assigned group', async (t) => {
  const controller = new AbortController();
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/events/12/optin');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.get('Authorization'), `Bearer ${token}`);
    assert.equal(options.headers.get('Content-Type'), 'application/json');
    assert.equal(options.signal, controller.signal);
    assert.deepEqual(JSON.parse(options.body), { interests: ['music', 'food'] });
    return json(group, 201);
  });
  assert.deepEqual(await optIn(12, ['music', 'food'], token, controller.signal), group);
  assert.equal(mock.mock.callCount(), 1);
});

test('optIn rejects an invalid group response', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json({ ...group, members: null }, 201));
  await assert.rejects(() => optIn(12, ['music'], token), (e) => e instanceof ApiError && e.code === 'invalid_response');
});

for (const [status, code] of [[403, 'no_ticket'], [409, 'already_joined'], [401, 'unauthorized']]) {
  test(`optIn preserves HTTP ${status} (${code}) without retrying`, async (t) => {
    const mock = t.mock.method(globalThis, 'fetch', async () => json({ error: code, message: 'Test error' }, status));
    await assert.rejects(() => optIn(12, ['music'], token), (e) => e instanceof ApiError && e.status === status && e.code === code);
    assert.equal(mock.mock.callCount(), 1);
  });
}

test('getMyGroups uses the authenticated GET endpoint', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/me/groups');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.get('Authorization'), `Bearer ${token}`);
    return json([group]);
  });
  assert.deepEqual(await getMyGroups(token), [group]);
});

test('getMyGroups returns an empty array when there are no groups', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json([]));
  assert.deepEqual(await getMyGroups(token), []);
});

test('getMyGroups rejects an invalid response', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json([{ ...group, event: { ...group.event, starts_at: 'invalid' } }]));
  await assert.rejects(() => getMyGroups(token), (e) => e instanceof ApiError && e.code === 'invalid_response');
});

test('leaveGroup sends DELETE with no body and handles 204', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/events/12/optin');
    assert.equal(options.method, 'DELETE');
    assert.equal(options.headers.get('Authorization'), `Bearer ${token}`);
    assert.equal(options.body, undefined);
    return new Response(null, { status: 204 });
  });
  assert.equal(await leaveGroup(12, token), undefined);
  assert.equal(mock.mock.callCount(), 1);
});

test('leaveGroup preserves 404 when the student already left', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => json({ error: 'not_found', message: 'Not joined' }, 404));
  await assert.rejects(() => leaveGroup(12, token), (e) => e instanceof ApiError && e.status === 404);
});
