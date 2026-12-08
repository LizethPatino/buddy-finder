
/**
 * REST API service for ticket ownership, interests,
 * matching requests and buddy group membership.
 *
 * Endpoint paths follow docs/api.md.
 * Response types will be finalised against the
 * implemented backend schemas.
 */

import { apiRequest } from './apiClient.ts';
import type { OptInRequest } from '../types/interest';

/**
 * Retrieves the available interests.
 * This endpoint is public.
 */
export function getInterests(
  signal?: AbortSignal
): Promise<unknown> {
  return apiRequest<unknown>('/interests', {
    signal,
  });
}

/**
 * Retrieves tickets belonging to the current user.
 */
export function getMyTickets(
  token: string,
  signal?: AbortSignal
): Promise<unknown> {
  return apiRequest<unknown>('/me/tickets', {
    token,
    signal,
  });
}

/**
 * Submits a student's request for buddy matching.
 * The student must hold a ticket for the event.
 */
export function createOptIn(
  eventId: number,
  payload: OptInRequest,
  token: string,
  signal?: AbortSignal
): Promise<unknown> {
  return apiRequest<unknown>(
    `/events/${eventId}/optin`,
    {
      method: 'POST',
      body: payload,
      token,
      signal,
    }
  );
}

/**
 * Updates an existing matching request.
 * Payload schema is awaiting backend confirmation.
 */
export function updateOptIn(
  eventId: number,
  payload: unknown,
  token: string,
  signal?: AbortSignal
): Promise<unknown> {
  return apiRequest<unknown>(
    `/events/${eventId}/optin`,
    {
      method: 'PATCH',
      body: payload,
      token,
      signal,
    }
  );
}

/**
 * Withdraws an existing matching request.
 * Expected success response: HTTP 204.
 */
export function withdrawOptIn(
  eventId: number,
  token: string,
  signal?: AbortSignal
): Promise<void> {
  return apiRequest<void>(
    `/events/${eventId}/optin`,
    {
      method: 'DELETE',
      token,
      signal,
    }
  );
}

/**
 * Retrieves groups belonging to the current user.
 */
export function getMyGroups(
  token: string,
  signal?: AbortSignal
): Promise<unknown> {
  return apiRequest<unknown>('/me/groups', {
    token,
    signal,
  });
}

/**
 * Retrieves a group and its member information.
 */
export function getGroup(
  groupId: number,
  token: string,
  signal?: AbortSignal
): Promise<unknown> {
  return apiRequest<unknown>(
    `/groups/${groupId}`,
    {
      token,
      signal,
    }
  );
}

/**
 * Accepts or declines group membership.
 * Payload schema is awaiting backend confirmation.
 */
export function updateGroupMembership(
  groupId: number,
  payload: unknown,
  token: string,
  signal?: AbortSignal
): Promise<unknown> {
  return apiRequest<unknown>(
    `/groups/${groupId}/membership`,
    {
      method: 'PATCH',
      body: payload,
      token,
      signal,
    }
  );
}
