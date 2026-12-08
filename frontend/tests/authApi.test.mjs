/** Authentication transport and schema regression tests. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { login, register, getCurrentUser } from '../src/api/authApi.ts';
import { tokenExpiry } from '../src/auth/session.ts';
const user = { id: 12, name: 'Test Student', email: 'student@example.com', role: 'student' };
const credentials = { email: user.email, password: 'fixture-password' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status });
test('login uses access_token and full user schema', async t => {
  const response = { access_token: 'test-token', user };
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => json(response));
  assert.deepEqual(await login(credentials), response);
  const [url, options] = fetchMock.mock.calls[0].arguments;
  assert.equal(url, '/api/auth/login'); assert.equal(options.method, 'POST');
  assert.deepEqual(JSON.parse(options.body), credentials); assert.equal(options.headers.has('Authorization'), false);
});
test('register sends only allowed fields', async t => {
  const payload = { ...credentials, name: user.name };
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => json(user, 201));
  assert.deepEqual(await register({ ...payload, role: 'staff' }), user);
  const [url, options] = fetchMock.mock.calls[0].arguments;
  assert.equal(url, '/api/auth/register'); assert.equal(options.method, 'POST'); assert.deepEqual(JSON.parse(options.body), payload);
});
test('getCurrentUser sends Bearer token', async t => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => json(user));
  assert.deepEqual(await getCurrentUser('test-token'), user);
  const [url, options] = fetchMock.mock.calls[0].arguments;
  assert.equal(url, '/api/me'); assert.equal(options.method, 'GET'); assert.equal(options.headers.get('Authorization'), 'Bearer test-token');
});
test('login preserves wrong_credentials', async t => {
  t.mock.method(globalThis, 'fetch', async () => json({ error: 'wrong_credentials', message: 'Wrong email or password.' }, 401));
  await assert.rejects(() => login(credentials), { status: 401, code: 'wrong_credentials' });
});
test('register preserves email_taken', async t => {
  t.mock.method(globalThis, 'fetch', async () => json({ error: 'email_taken', message: 'Email already registered.' }, 409));
  await assert.rejects(() => register({ ...credentials, name: user.name }), { status: 409, code: 'email_taken' });
});
test('getCurrentUser preserves 401', async t => {
  t.mock.method(globalThis, 'fetch', async () => json({ error: 'unauthorized', message: 'Log in again.' }, 401));
  await assert.rejects(() => getCurrentUser('expired-token'), { status: 401 });
});
test('login preserves rate limit', async t => {
  t.mock.method(globalThis, 'fetch', async () => json({ error: 'rate_limit', message: 'Wait a minute.' }, 429));
  await assert.rejects(() => login(credentials), { status: 429 });
});
test('login rejects missing access_token', async t => {
  t.mock.method(globalThis, 'fetch', async () => json({ token: 'old-field', user }));
  await assert.rejects(() => login(credentials), { code: 'invalid_response' });
});
test('getCurrentUser rejects unknown role', async t => {
  t.mock.method(globalThis, 'fetch', async () => json({ ...user, role: 'admin' }));
  await assert.rejects(() => getCurrentUser('token'), { code: 'invalid_response' });
});
test('tokenExpiry reads expiry and rejects malformed payload', () => {
  const payload = Buffer.from(JSON.stringify({ exp: 1800000000 })).toString('base64url');
  assert.equal(tokenExpiry(`header.${payload}.signature`), 1800000000000);
  assert.equal(tokenExpiry('not-a-jwt'), null);
});
