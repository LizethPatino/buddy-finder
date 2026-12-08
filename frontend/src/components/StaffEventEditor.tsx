/** Side panel for creating, editing or duplicating an event. Times are entered in London time. */
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { EventRequest, EventResponse } from '../types/eventApi';
import { validateDraft, type Draft, type DraftErrors as Errors } from '../utils/eventDraft';
import { fromLondonInput, toLondonInput } from '../utils/londonTime';

export type EditorMode = { kind: 'new' } | { kind: 'edit'; event: EventResponse } | { kind: 'duplicate'; event: EventResponse };

const LIMITS = { title: 200, venue: 200, meeting: 200, url: 500 } as const;

const previewDate = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London',
});

/** The form's starting values for each mode. */
function initialDraft(mode: EditorMode): Draft {
  if (mode.kind === 'new') return { title: '', venue: '', starts: '', meeting: '', url: '' };
  const { event } = mode;
  return {
    title: event.title,
    venue: event.venue,
    starts: toLondonInput(event.starts_at),
    meeting: event.meeting_point ?? '',
    url: event.native_url ?? '',
  };
}

interface Props {
  mode: EditorMode;
  pending: boolean;
  serverError: string;
  onSave: (payload: EventRequest) => void;
  onClose: () => void;
}

/** Modal side panel: the browser handles focus trapping and Esc via <dialog>. */
export default function StaffEventEditor({ mode, pending, serverError, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(() => initialDraft(mode));
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function change(field: keyof Draft, value: string) {
    setDraft(old => ({ ...old, [field]: value }));
    setErrors(old => ({ ...old, [field]: undefined }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateDraft(draft);
    setErrors(result.errors);
    if (result.payload) onSave(result.payload);
  }

  const heading = mode.kind === 'new' ? 'New event' : mode.kind === 'edit' ? 'Edit event' : 'Duplicate event';
  const previewStart = fromLondonInput(draft.starts);
  const venueChanged = mode.kind === 'edit' && draft.venue.trim() !== mode.event.venue;

  /** One labelled field with its counter and error. */
  function field(name: keyof Draft, label: string, input: ReactNode, hint?: string) {
    const limit = name in LIMITS ? LIMITS[name as keyof typeof LIMITS] : undefined;
    return (
      <div className={`staff-field${errors[name] ? ' staff-field-invalid' : ''}`}>
        <div className="staff-field-label">
          <label htmlFor={`event-${name}`}>{label}</label>
          {limit && <span className="staff-counter">{draft[name].length}/{limit}</span>}
        </div>
        {input}
        {errors[name] ? <p className="staff-field-error" id={`event-${name}-error`}>{errors[name]}</p> : hint && <p className="staff-field-hint">{hint}</p>}
      </div>
    );
  }

  const describedBy = (name: keyof Draft) => (errors[name] ? `event-${name}-error` : undefined);

  return (
    <dialog ref={dialog} className="staff-drawer" aria-labelledby="staff-drawer-title" onCancel={event => { event.preventDefault(); if (!pending) onClose(); }}>
      <form className="staff-drawer-body" onSubmit={submit} noValidate>
        <header className="staff-drawer-header">
          <h3 id="staff-drawer-title">{heading}</h3>
          <button type="button" className="staff-icon-button" onClick={onClose} disabled={pending} aria-label="Close">×</button>
        </header>

        <div className="staff-drawer-scroll">
        <div className="staff-drawer-fields">
          {field('title', 'Event title',
            <input id="event-title" maxLength={LIMITS.title} value={draft.title} disabled={pending} aria-invalid={!!errors.title} aria-describedby={describedBy('title')} onChange={e => change('title', e.target.value)} placeholder="Winter Social" autoFocus />)}
          {field('venue', 'Venue',
            <input id="event-venue" maxLength={LIMITS.venue} value={draft.venue} disabled={pending} aria-invalid={!!errors.venue} aria-describedby={describedBy('venue')} onChange={e => change('venue', e.target.value)} placeholder="Students' Union, Mile End" />,
            venueChanged ? 'The map location will be looked up again when you save.' : 'A clear place name or address helps students find it on the map.')}
          {field('starts', 'Date and time (London)',
            <input id="event-starts" type="datetime-local" value={draft.starts} disabled={pending} aria-invalid={!!errors.starts} aria-describedby={describedBy('starts')} onChange={e => change('starts', e.target.value)} />,
            'Students see this in UK time.')}
          {field('meeting', 'Meeting point (optional)',
            <input id="event-meeting" maxLength={LIMITS.meeting} value={draft.meeting} disabled={pending} onChange={e => change('meeting', e.target.value)} placeholder="Hub entrance, 20 min before" />,
            'Where buddy groups meet up before the event.')}
          {field('url', 'Ticket link (optional)',
            <input id="event-url" type="url" maxLength={LIMITS.url} value={draft.url} disabled={pending} aria-invalid={!!errors.url} aria-describedby={describedBy('url')} onChange={e => change('url', e.target.value)} placeholder="https://www.qmsu.org/events/…" />,
            'Students use it to claim a ticket on the Students’ Union site.')}
        </div>

        <section className="staff-preview" aria-label="Preview">
          <p className="staff-preview-label">How students see it</p>
          <div className="staff-preview-card">
            <h4>{draft.title.trim() || 'Event title'}</h4>
            <p>{previewStart ? previewDate.format(new Date(previewStart)) : 'Date and time'}</p>
            <p>{draft.venue.trim() || 'Venue'}</p>
            {draft.meeting.trim() && <p className="staff-preview-meeting">Meet: {draft.meeting.trim()}</p>}
          </div>
        </section>

        {serverError && <p className="staff-error" role="alert">{serverError}</p>}
        </div>

        <footer className="staff-drawer-footer">
          <button type="button" className="secondary-button" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="submit" className="primary-button" disabled={pending} aria-busy={pending}>
            {pending ? 'Saving…' : mode.kind === 'edit' ? 'Save changes' : 'Create event'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
