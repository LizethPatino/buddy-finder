/** Authenticated access to staff event statistics. */
import { ApiError, apiRequest } from './apiClient.ts';
import type { AdminStats, EventStats, StatsTotals } from '../types/admin';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isTotals(value: unknown): value is StatsTotals {
  return isRecord(value) &&
    isCount(value.events) && isCount(value.tickets) && isCount(value.optins) &&
    isCount(value.looking) && isCount(value.groups);
}

function isEventStats(value: unknown): value is EventStats {
  return isRecord(value) &&
    isCount(value.event_id) && value.event_id > 0 &&
    typeof value.title === 'string' &&
    typeof value.starts_at === 'string' && Number.isFinite(Date.parse(value.starts_at)) &&
    isCount(value.ticket_count) && isCount(value.optin_count) &&
    isCount(value.looking_count) && isCount(value.group_count);
}

/** Load and validate the staff-only statistics response. */
export async function getAdminStats(token: string, signal?: AbortSignal): Promise<AdminStats> {
  const data = await apiRequest<unknown>('/admin/stats', { token, signal });
  if (!isRecord(data) || !isTotals(data.totals) ||
      !Array.isArray(data.events) || !data.events.every(isEventStats)) {
    throw new ApiError(200, 'invalid_response', 'The server returned invalid event statistics.');
  }
  return { totals: data.totals, events: data.events };
}
