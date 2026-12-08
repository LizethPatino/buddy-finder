/** Staff statistics returned by GET /api/admin/stats. */
export interface StatsTotals {
  events: number;
  tickets: number;
  optins: number;
  looking: number;
  groups: number;
}

export interface EventStats {
  event_id: number;
  title: string;
  starts_at: string;
  ticket_count: number;
  optin_count: number;
  looking_count: number;
  group_count: number;
}

export interface AdminStats {
  totals: StatsTotals;
  events: EventStats[];
}
