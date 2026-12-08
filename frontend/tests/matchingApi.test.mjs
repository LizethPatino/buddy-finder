
/**
 * Tests the matching API HTTP transport.
 * Mock responses are not final backend schemas.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { ApiError } from '../src/api/apiClient.ts';

import {
  getInterests,
  getMyTickets,
  createOptIn,
  updateOptIn,
  withdrawOptIn,
  getMyGroups,
  getGroup,
  updateGroupMembership,
} from '../src/api/matchingApi.ts';

const TOKEN = 'test-token';

const interests = {
  interests: ['music', 'first_year'],
};

// Transport-only sample bodies.
// Final PATCH schemas will be confirmed by the backend.
const membership = {
  membership: 'accepted',
};

const cases = [
  {
    name: 'getInterests sends public GET request',
    path: '/api/interests',
    method: 'GET',
    authenticated: false,
    call: () => getInterests(),
  },
  {
    name: 'getMyTickets sends authenticated GET request',
    path: '/api/me/tickets',
    method: 'GET',
    call: () => getMyTickets(TOKEN),
  },
  {
    name: 'createOptIn sends interests and JWT',
    path: '/api/events/12/optin',
    method: 'POST',
    body: interests,
    status: 201,
    call: () => createOptIn(12, interests, TOKEN),
  },
  {
    name: 'updateOptIn sends PATCH request',
    path: '/api/events/12/optin',
    method: 'PATCH',
    body: interests,
    call: () => updateOptIn(12, interests, TOKEN),
  },
  {
    name: 'withdrawOptIn handles HTTP 204',
    path: '/api/events/12/optin',
    method: 'DELETE',
    status: 204,
    call: () => withdrawOptIn(12, TOKEN),
  },
  {
    name: 'getMyGroups retrieves current user groups',
    path: '/api/me/groups',
    method: 'GET',
    call: () => getMyGroups(TOKEN),
  },
  {
    name: 'getGroup uses the correct group ID',
    path: '/api/groups/31',
    method: 'GET',
    call: () => getGroup(31, TOKEN),
  },
  {
    name: 'updateGroupMembership sends PATCH and JWT',
    path: '/api/groups/31/membership',
    method: 'PATCH',
    body: membership,
    call: () =>
      updateGroupMembership(31, membership, TOKEN),
  },
];

for (const item of cases) {
  test(item.name, async (t) => {
    const status = item.status ?? 200;

    // Generic fixture verifies transport only.
    const responseData = { fixture: true };

    const fetchMock = t.mock.method(
      globalThis,
      'fetch',
      async (url, options) => {
        assert.equal(url, item.path);
        assert.equal(options.method, item.method);

        assert.equal(
          options.headers.get('Authorization'),
          item.authenticated === false
            ? null
            : `Bearer ${TOKEN}`
        );

        if (item.body !== undefined) {
          assert.equal(
            options.headers.get('Content-Type'),
            'application/json'
          );

          assert.deepEqual(
            JSON.parse(options.body),
            item.body
          );
        } else {
          assert.equal(options.body, undefined);
        }

        return new Response(
          status === 204
            ? null
            : JSON.stringify(responseData),
          { status }
        );
      }
    );

    const result = await item.call();

    assert.deepEqual(
      result,
      status === 204
        ? undefined
        : responseData
    );

    assert.equal(fetchMock.mock.callCount(), 1);
  });
}

test('createOptIn preserves no_ticket error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    new Response(
      JSON.stringify({
        error: 'no_ticket',
        message: 'You need a ticket for this event.',
      }),
      { status: 403 }
    )
  );

  await assert.rejects(
    () => createOptIn(12, interests, TOKEN),
    (error) =>
      error instanceof ApiError &&
      error.status === 403 &&
      error.code === 'no_ticket'
  );
});

test('createOptIn preserves HTTP 409 conflict', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    new Response(
      JSON.stringify({
        error: 'already_opted_in',
        message: 'A matching request already exists.',
      }),
      { status: 409 }
    )
  );

  await assert.rejects(
    () => createOptIn(12, interests, TOKEN),
    (error) =>
      error instanceof ApiError &&
      error.status === 409
  );
});
