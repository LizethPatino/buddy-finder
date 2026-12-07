/**
 * REST API service for retrieving Buddy Finder events.
 */

import { apiRequest } from './apiClient.ts';

import type {
  EventQuery,
  EventRequest,
  EventResponse,
  EventsPageResponse,
} from '../types/eventApi';

import type { BuddyEvent } from '../types/event';

/**
 * Retrieves a paginated list of events.
 * This endpoint does not require authentication.
 */
export function getEvents(
  query: EventQuery = {},
  signal?: AbortSignal
): Promise<EventsPageResponse> {

  const params = new URLSearchParams();

  if (query.from !== undefined) {
    params.set('from', query.from);
  }

  if (query.to !== undefined) {
    params.set('to', query.to);
  }

  if (query.page !== undefined) {
    params.set('page', String(query.page));
  }

  if (query.perPage !== undefined) {
    params.set('per_page', String(query.perPage));
  }

  const queryString = params.toString();

  return apiRequest<EventsPageResponse>(
    queryString
      ? `/events?${queryString}`
      : '/events',
    { signal }
  );
}

/**
 * Retrieves a single event using its database ID.
 */
export function getEventById(
  eventId: number,
  signal?: AbortSignal
): Promise<EventResponse> {

  return apiRequest<EventResponse>(
    `/events/${eventId}`,
    { signal }
  );
}

/**
 * Converts an API event into the existing UI model.
 * Dates are displayed in London's local timezone.
 */
export function toBuddyEvent(
  event: EventResponse
): BuddyEvent {

  const startsAt = new Date(event.starts_at);

  const date = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Europe/London',
  }).format(startsAt);

  return {
    id: event.id,
    title: event.title,
    date,
    location: event.venue,
  };
}

/** Create an event with staff authorization. */
export function createEvent(payload: EventRequest, token: string, signal?: AbortSignal): Promise<EventResponse> {
  return apiRequest<EventResponse>('/events', { method: 'POST', body: payload, token, signal });
}
/** Replace the complete editable event record. */
export function updateEvent(id: number, payload: EventRequest, token: string, signal?: AbortSignal): Promise<EventResponse> {
  return apiRequest<EventResponse>(`/events/${id}`, { method: 'PUT', body: payload, token, signal });
}
/** Delete an event; the backend cascades related records. */
export function deleteEvent(id: number, token: string, signal?: AbortSignal): Promise<void> {
  return apiRequest<void>(`/events/${id}`, { method: 'DELETE', token, signal });
}
