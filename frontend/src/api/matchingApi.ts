/** REST API calls for buddy matching. */
import { ApiError, apiRequest } from './apiClient.ts';
import { interestLabel } from '../data/interestLabels.ts';
import type { Interest } from '../types/interest';
import type { Group, Ticket } from '../types/matching';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' && item.trim().length > 0);
}

function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isGroup(value: unknown): value is Group {
  if (!isRecord(value) || !isId(value.id) || typeof value.ready !== 'boolean') return false;
  const event = value.event;
  return isRecord(event) && isId(event.id) && typeof event.title === 'string' &&
    typeof event.venue === 'string' && typeof event.starts_at === 'string' &&
    Number.isFinite(Date.parse(event.starts_at)) &&
    (event.meeting_point === null || typeof event.meeting_point === 'string') &&
    Array.isArray(value.members) && value.members.every((member: unknown) =>
      isRecord(member) && typeof member.name === 'string' &&
      typeof member.is_me === 'boolean' && isStringList(member.interests)
    );
}

function invalidResponse(status: number): ApiError {
  return new ApiError(status, 'invalid_response', 'The server returned unexpected matching information. Please refresh and try again.');
}

/** Loads the available interest IDs from the public API. */
export async function getInterests(signal?: AbortSignal): Promise<Interest[]> {
  const response = await apiRequest<unknown>('/interests', { signal });
  if (!isRecord(response) || !isStringList(response.interests)) throw invalidResponse(200);
  return [...new Set(response.interests)].map((id) => ({ id, label: interestLabel(id) }));
}

/** Joins Buddy Finder for an event. The server enforces ticket ownership. */
export async function optIn(
  eventId: number,
  interests: string[],
  token: string,
  signal?: AbortSignal
): Promise<Group> {
  const group = await apiRequest<unknown>(`/events/${eventId}/optin`, {
    method: 'POST', body: { interests }, token, signal,
  });
  if (!isGroup(group)) throw invalidResponse(201);
  return group;
}

/** Retrieves the student's groups, soonest event first. */
export async function getMyGroups(token: string, signal?: AbortSignal): Promise<Group[]> {
  const groups = await apiRequest<unknown>('/me/groups', { token, signal });
  if (!Array.isArray(groups) || !groups.every(isGroup)) throw invalidResponse(200);
  return groups;
}

/** Validates ticket ownership data before it is used by the UI. */
function isTicket(value: unknown): value is Ticket {
  if (!isRecord(value) || !isId(value.id) || typeof value.claimed_at !== 'string' ||
    !Number.isFinite(Date.parse(value.claimed_at))) return false;
  const event = value.event;
  return isRecord(event) && isId(event.id) && typeof event.title === 'string' &&
    typeof event.venue === 'string' && typeof event.starts_at === 'string' &&
    Number.isFinite(Date.parse(event.starts_at));
}

/** Retrieves and validates the logged-in user's tickets, soonest event first. */
export async function getMyTickets(token: string, signal?: AbortSignal): Promise<Ticket[]> {
  const tickets = await apiRequest<unknown>('/me/tickets', { token, signal });
  if (!Array.isArray(tickets) || !tickets.every(isTicket)) {
    throw new ApiError(200, 'invalid_response', 'The server returned unexpected ticket information. Please refresh and try again.');
  }
  return tickets;
}

/** Leaves Buddy Finder for an event. A successful DELETE has no body. */
export function leaveGroup(eventId: number, token: string, signal?: AbortSignal): Promise<void> {
  return apiRequest<void>(`/events/${eventId}/optin`, { method: 'DELETE', token, signal });
}
