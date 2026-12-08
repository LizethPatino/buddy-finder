/** Staff mutation transport tests; these do not verify server authorization. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEvent, updateEvent, deleteEvent } from '../src/api/eventsApi.ts';
const payload = { title: 'Fixture event', venue: 'QMUL', starts_at: '2026-12-10T19:00:00Z', meeting_point: null, native_url: null };
const event = { id: 87, ...payload, latitude: null, longitude: null, weather: null, weather_updated_at: null, looking_count: 0 };
const json = (data, status) => new Response(JSON.stringify(data), { status });
for (const [method, path, operation, status] of [
  ['POST', '/api/events', () => createEvent(payload, 'staff-token'), 201],
  ['PUT', '/api/events/87', () => updateEvent(87, payload, 'staff-token'), 200],
]) {
  test(`${method} sends JWT and complete event payload`, async t => {
    const mock = t.mock.method(globalThis, 'fetch', async () => json(event, status));
    assert.deepEqual(await operation(), event);
    const [url, options] = mock.mock.calls[0].arguments;
    assert.equal(url, path); assert.equal(options.method, method);
    assert.equal(options.headers.get('Authorization'), 'Bearer staff-token'); assert.deepEqual(JSON.parse(options.body), payload);
  });
}
test('DELETE returns no content', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  assert.equal(await deleteEvent(87, 'staff-token'), undefined);
  const [url, options] = mock.mock.calls[0].arguments;
  assert.equal(url, '/api/events/87'); assert.equal(options.method, 'DELETE'); assert.equal(options.headers.get('Authorization'), 'Bearer staff-token');
});
for (const status of [401, 403, 404]) {
  test(`staff mutation preserves HTTP ${status}`, async t => {
    t.mock.method(globalThis, 'fetch', async () => json({ error: 'fixture_error', message: 'Fixture error' }, status));
    await assert.rejects(() => updateEvent(87, payload, 'staff-token'), { status });
  });
}
