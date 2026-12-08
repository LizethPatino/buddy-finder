/** Validate the staff event form and turn it into the API request body. */
import type { EventRequest } from '../types/eventApi';
import { fromLondonInput } from './londonTime.ts';

export type Draft = { title: string; venue: string; starts: string; meeting: string; url: string };
export type DraftErrors = Partial<Record<keyof Draft, string>>;

/** Check every field and build the API body, or return the problems per field. */
export function validateDraft(draft: Draft): { payload?: EventRequest; errors: DraftErrors } {
  const errors: DraftErrors = {};
  const title = draft.title.trim(), venue = draft.venue.trim(), meeting = draft.meeting.trim(), url = draft.url.trim();
  if (!title) errors.title = 'Give the event a title.';
  if (!venue) errors.venue = 'Add where the event is.';
  const startsAt = fromLondonInput(draft.starts);
  if (!draft.starts) errors.starts = 'Pick a date and time.';
  else if (!startsAt) errors.starts = 'That time doesn’t exist in London (the clocks go forward). Pick another.';
  if (url) {
    try {
      if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error();
    } catch {
      errors.url = 'Use a full link starting with https://';
    }
  }
  if (Object.keys(errors).length) return { errors };
  return { errors, payload: { title, venue, starts_at: startsAt!, meeting_point: meeting || null, native_url: url || null } };
}
