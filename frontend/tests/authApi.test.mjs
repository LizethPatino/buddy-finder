
/**
 * Unit tests for the authentication API service.
 *
 * Mock payloads verify HTTP transport behaviour,
 * not the final backend authentication schemas.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  login,
  register,
  getCurrentUser,
} from '../src/api/authApi.ts';

/**
 * Verifies the login HTTP method, URL and request body.
 */
test('login sends a POST request with JSON', async (t) => {

  const payload = {
    email: 'student@example.com',
    password: 'fixture-password',
  };

  const expected = {
    token: 'test-token',
    user: { id: 1 },
  };

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify(expected),
      { status: 200 }
    )
  );

  const result = await login(payload);

  assert.deepEqual(result, expected);

  const [url, options] =
    fetchMock.mock.calls[0].arguments;

  assert.equal(url, '/api/auth/login');
  assert.equal(options.method, 'POST');

  assert.deepEqual(
    JSON.parse(options.body),
    payload
  );

  assert.equal(
    options.headers.has('Authorization'),
    false
  );
});

/**
 * Verifies the registration endpoint.
 */
test('register sends a POST request', async (t) => {

  const payload = {
    name: 'Test Student',
    email: 'student@example.com',
    password: 'fixture-password',
  };

  const expected = { id: 1 };

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify(expected),
      { status: 201 }
    )
  );

  const result = await register(payload);

  assert.deepEqual(result, expected);

  const [url, options] =
    fetchMock.mock.calls[0].arguments;

  assert.equal(url, '/api/auth/register');
  assert.equal(options.method, 'POST');

  assert.deepEqual(
    JSON.parse(options.body),
    payload
  );
});

/**
 * Verifies authorization when loading the current user.
 */
test('getCurrentUser includes Bearer JWT', async (t) => {

  const expected = {
    id: 1,
    role: 'student',
  };

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify(expected),
      { status: 200 }
    )
  );

  const result = await getCurrentUser('test-token');

  assert.deepEqual(result, expected);

  const [url, options] =
    fetchMock.mock.calls[0].arguments;

  assert.equal(url, '/api/me');
  assert.equal(options.method, 'GET');

  assert.equal(
    options.headers.get('Authorization'),
    'Bearer test-token'
  );
});

/**
 * Verifies invalid login credentials are reported.
 */
test('login propagates HTTP 401', async (t) => {

  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify({
        error: 'invalid_credentials',
        message: 'Incorrect credentials.',
      }),
      { status: 401 }
    )
  );

  await assert.rejects(
    () => login({
      email: 'student@example.com',
      password: 'incorrect-fixture',
    }),
    {
      name: 'ApiError',
      status: 401,
      code: 'invalid_credentials',
    }
  );
});

/**
 * Verifies duplicate registration errors.
 */
test('register propagates HTTP 409', async (t) => {

  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify({
        error: 'email_taken',
        message: 'Email already registered.',
      }),
      { status: 409 }
    )
  );

  await assert.rejects(
    () => register({
      name: 'Test Student',
      email: 'student@example.com',
      password: 'fixture-password',
    }),
    {
      name: 'ApiError',
      status: 409,
      code: 'email_taken',
    }
  );
});

/**
 * Verifies expired or invalid session errors.
 */
test('getCurrentUser propagates HTTP 401', async (t) => {

  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(
      JSON.stringify({
        error: 'unauthorized',
        message: 'Your login has expired.',
      }),
      { status: 401 }
    )
  );

  await assert.rejects(
    () => getCurrentUser('expired-test-token'),
    {
      name: 'ApiError',
      status: 401,
      code: 'unauthorized',
    }
  );
});
