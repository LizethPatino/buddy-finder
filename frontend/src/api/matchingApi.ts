/**
 * REST API calls for buddy matching.
 */

import { apiRequest } from './apiClient.ts';

import type { Group, Ticket } from '../types/matching';

/**
 * Joins Buddy Finder for an event and returns the group straight away.
 * Students only. 403 without a ticket, 409 if already joined.
 */
export function optIn(
  eventId: number,
  interests: string[],
  token: string,
  signal?: AbortSignal
): Promise<Group> {
  return apiRequest<Group>(`/events/${eventId}/optin`, {
    method: 'POST',
    body: { interests },
    token,
    signal,
  });
}

/**
 * Retrieves the student's groups, soonest event first.
 */
export function getMyGroups(
  token: string,
  signal?: AbortSignal
): Promise<Group[]> {
  return apiRequest<Group[]>('/me/groups', { token, signal });
}

/**
 * Retrieves the logged-in user's tickets, soonest event first.
 */
export function getMyTickets(
  token: string,
  signal?: AbortSignal
): Promise<Ticket[]> {
  return apiRequest<Ticket[]>('/me/tickets', { token, signal });
}

/**
 * Leaves Buddy Finder for an event. 404 if the student had not joined.
 */
export function leaveGroup(
  eventId: number,
  token: string,
  signal?: AbortSignal
): Promise<void> {
  return apiRequest<void>(`/events/${eventId}/optin`, {
    method: 'DELETE',
    token,
    signal,
  });
}