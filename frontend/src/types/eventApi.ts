/**
 * Request and response models for the Flask events API.
 * Based on the backend EventSchema and EventPageSchema.
 */

/**
 * Event returned by the backend.
 */
export interface EventResponse {
  id: number;
  title: string;
  venue: string;
  starts_at: string;
  meeting_point: string | null;
  native_url: string | null;
  latitude: number | null;
  longitude: number | null;
  weather: unknown;
  weather_updated_at: string | null;
  looking_count: number;
}

/**
 * Paginated response from GET /api/events.
 */
export interface EventsPageResponse {
  items: EventResponse[];
  page: number;
  per_page: number;
  total: number;
}

/**
 * Optional filters for retrieving events.
 */
export interface EventQuery {
  from?: string;
  to?: string;
  page?: number;
  perPage?: number;
}

/** Full event creation or replacement payload. Omitted optional fields are cleared. */
export interface EventRequest {
  title: string;
  venue: string;
  starts_at: string;
  meeting_point?: string | null;
  native_url?: string | null;
}
