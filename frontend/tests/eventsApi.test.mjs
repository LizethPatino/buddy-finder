
/**
 * Unit tests for the events API service and UI mapping.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  getEvents,
  getEventById,
  toBuddyEvent,
} from '../src/api/eventsApi.ts';

const sampleEvent = {
  id: 12,
  title: 'Winter Social',
  venue: "Students' Union",
  starts_at: '2026-12-04T19:00:00Z',
  meeting_point: 'Hub entrance',
  native_url: null,
  latitude: null,
  longitude: null,
  weather: null,
  weather_updated_at: null,
  looking_count: 3,
};

/**
 * Verifies the paginated event response.
 */
test('getEvents returns a page of events', async (t) => {

  const expected = {
    items: [sampleEvent],
    page: 1,
    per_page: 20,
    total: 1,
  };

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify(expected),
      { status: 200 }
    )
  );

  const result = await getEvents();

  assert.deepEqual(result, expected);

  const [url, options] =
    fetchMock.mock.calls[0].arguments;

  assert.equal(url, '/api/events');
  assert.equal(options.method, 'GET');

  assert.equal(
    options.headers.has('Authorization'),
    false
  );
});

/**
 * Verifies date filters and pagination parameters.
 */
test('getEvents constructs query parameters', async (t) => {

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify({
        items: [],
        page: 2,
        per_page: 10,
        total: 0,
      }),
      { status: 200 }
    )
  );

  await getEvents({
    from: '2026-12-02T00:00:00Z',
    to: '2026-12-10T23:59:59Z',
    page: 2,
    perPage: 10,
  });

  const [url] =
    fetchMock.mock.calls[0].arguments;

  const parsed = new URL(
    url,
    'http://localhost'
  );

  assert.equal(parsed.pathname, '/api/events');

  assert.equal(
    parsed.searchParams.get('from'),
    '2026-12-02T00:00:00Z'
  );

  assert.equal(
    parsed.searchParams.get('to'),
    '2026-12-10T23:59:59Z'
  );

  assert.equal(
    parsed.searchParams.get('page'),
    '2'
  );

  assert.equal(
    parsed.searchParams.get('per_page'),
    '10'
  );
});

/**
 * Verifies retrieval of an individual event.
 */
test('getEventById retrieves the correct event', async (t) => {

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify(sampleEvent),
      { status: 200 }
    )
  );

  const result = await getEventById(12);

  assert.deepEqual(result, sampleEvent);

  const [url] =
    fetchMock.mock.calls[0].arguments;

  assert.equal(url, '/api/events/12');
});

/**
 * Verifies unknown events propagate an API error.
 */
test('getEventById handles HTTP 404', async (t) => {

  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify({
        error: 'not_found',
        message: 'Event not found.',
      }),
      { status: 404 }
    )
  );

  await assert.rejects(
    () => getEventById(999999),
    {
      name: 'ApiError',
      status: 404,
      code: 'not_found',
    }
  );
});

/**
 * Verifies conversion from API data to UI data.
 */
test('toBuddyEvent maps API fields to UI fields', () => {

  const result = toBuddyEvent(sampleEvent);

  assert.equal(result.id, 12);
  assert.equal(result.title, 'Winter Social');
  assert.equal(result.location, "Students' Union");

  assert.match(result.date, /4 Dec 2026/);
  assert.match(result.date, /19:00/);
});

/**
 * Verifies British Summer Time conversion.
 */
test('toBuddyEvent displays London summer time', () => {

  const result = toBuddyEvent({
    ...sampleEvent,
    starts_at: '2026-07-04T19:00:00Z',
  });

  assert.match(result.date, /20:00/);
});
