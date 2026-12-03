
/**
 * Unit tests for the shared Buddy Finder API client.
 *
 * Fetch is mocked so tests do not require
 * a running Flask server or PostgreSQL database.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  apiRequest,
  ApiError,
} from '../src/api/apiClient.ts';

/**
 * Verifies successful GET requests and JSON parsing.
 */
test('GET request returns JSON data', async (t) => {

  const expected = { status: 'ok' };

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify(expected),
      { status: 200 }
    )
  );

  const result = await apiRequest('/health');

  assert.deepEqual(result, expected);

  const [url, options] =
    fetchMock.mock.calls[0].arguments;

  assert.equal(url, '/api/health');
  assert.equal(options.method, 'GET');

  assert.equal(
    options.headers.get('Accept'),
    'application/json'
  );

  assert.equal(
    options.headers.has('Authorization'),
    false
  );
});

/**
 * Verifies JSON serialisation and Bearer authentication.
 */
test('POST request includes JSON and JWT', async (t) => {

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify({ optin_id: 87 }),
      { status: 201 }
    )
  );

  const payload = {
    interests: ['music', 'first_year'],
  };

  await apiRequest('/events/12/optin', {
    method: 'POST',
    body: payload,
    token: 'test-token',
  });

  const [url, options] =
    fetchMock.mock.calls[0].arguments;

  assert.equal(url, '/api/events/12/optin');
  assert.equal(options.method, 'POST');

  assert.equal(
    options.headers.get('Authorization'),
    'Bearer test-token'
  );

  assert.equal(
    options.headers.get('Content-Type'),
    'application/json'
  );

  assert.deepEqual(
    JSON.parse(options.body),
    payload
  );
});

/**
 * Verifies preservation of structured backend errors.
 */
test('HTTP 403 throws structured ApiError', async (t) => {

  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify({
        error: 'no_ticket',
        message: 'You need a ticket.',
      }),
      { status: 403 }
    )
  );

  await assert.rejects(
    () => apiRequest('/events/12/optin'),
    {
      name: 'ApiError',
      status: 403,
      code: 'no_ticket',
      message: 'You need a ticket.',
    }
  );
});

/**
 * Verifies successful deletion without a JSON body.
 */
test('HTTP 204 returns undefined', async (t) => {

  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      null,
      { status: 204 }
    )
  );

  const result = await apiRequest(
    '/events/12/optin',
    { method: 'DELETE' }
  );

  assert.equal(result, undefined);
});

/**
 * Verifies handling of failed network requests.
 */
test('Network failure throws ApiError', async (t) => {

  t.mock.method(
    globalThis,
    'fetch',
    async () => {
      throw new TypeError('Failed to fetch');
    }
  );

  await assert.rejects(
    () => apiRequest('/events'),
    {
      name: 'ApiError',
      status: 0,
      code: 'network_error',
    }
  );
});

/**
 * Verifies unexpected non-JSON success responses.
 */
test('Invalid JSON response throws ApiError', async (t) => {

  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      '<html>Unexpected response</html>',
      { status: 200 }
    )
  );

  await assert.rejects(
    () => apiRequest('/events'),
    {
      name: 'ApiError',
      code: 'invalid_response',
    }
  );
});

/**
 * Verifies proxy errors without a JSON error body.
 */
test('Non-JSON server error is handled safely', async (t) => {

  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      '<html>Bad Gateway</html>',
      { status: 502 }
    )
  );

  await assert.rejects(
    () => apiRequest('/health'),
    {
      name: 'ApiError',
      status: 502,
      code: 'http_error',
    }
  );
});

/**
 * Verifies that request cancellation is preserved.
 */
test('Aborted requests retain their original error', async (t) => {

  const abortError = new DOMException(
    'Request aborted',
    'AbortError'
  );

  t.mock.method(
    globalThis,
    'fetch',
    async () => {
      throw abortError;
    }
  );

  await assert.rejects(
    () => apiRequest('/events'),
    { name: 'AbortError' }
  );
});

/**
 * Verifies that the custom error extends Error.
 */
test('ApiError preserves standard Error behaviour', () => {

  const error = new ApiError(
    409,
    'email_taken',
    'Email already registered.'
  );

  assert.ok(error instanceof Error);
  assert.ok(error instanceof ApiError);
  assert.equal(error.status, 409);
  assert.equal(error.code, 'email_taken');
});
