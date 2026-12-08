/**
 * Data models for the matching API: groups and their members.
 * Based on the backend GroupSchema.
 */

/** Someone in a group: first name and interests only, never an email. */
export interface GroupMember {
  name: string;
  interests: string[];
  is_me: boolean;
}

/** The event a group is for. */
export interface GroupEvent {
  id: number;
  title: string;
  venue: string;
  starts_at: string;
  meeting_point: string | null;
}

/** A ticket the student claimed on Native, with its event. Based on the backend TicketSchema. */
export interface Ticket {
  id: number;
  claimed_at: string;
  event: { id: number; title: string; venue: string; starts_at: string };
}

/** A student's group for one event. Ready once it has 3 or more members. */
export interface Group {
  id: number;
  event: GroupEvent;
  ready: boolean;
  members: GroupMember[];
}