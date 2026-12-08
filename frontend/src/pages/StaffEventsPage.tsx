/** Staff event administration using the confirmed REST contract. */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../api/apiClient';
import { createEvent, deleteEvent, getEvents, toBuddyEvent, updateEvent } from '../api/eventsApi';
import { useAuth } from '../auth/AuthContext';
import ApiStatus from '../components/ApiStatus';
import StaffStatistics from '../components/StaffStatistics';
import { useApiResource } from '../hooks/useApiResource';
import type { EventRequest, EventResponse } from '../types/eventApi';
import './StaffEventsPage.css';

const PAGE_SIZE = 20;
type Draft = { title: string; venue: string; starts: string; meeting: string; url: string };
/** A blank event form. The input explicitly uses UTC, not browser local time. */
function blank(): Draft { return { title: '', venue: '', starts: '', meeting: '', url: '' }; }
/** Preserve all editable fields when replacing an existing event. */
function fromEvent(event: EventResponse): Draft {
  return { title: event.title, venue: event.venue, starts: new Date(event.starts_at).toISOString().slice(0, 19), meeting: event.meeting_point ?? '', url: event.native_url ?? '' };
}
/** Validate fields before constructing the full PUT/POST body. */
function payloadOf(draft: Draft): EventRequest {
  const title = draft.title.trim(), venue = draft.venue.trim(), meeting = draft.meeting.trim(), url = draft.url.trim();
  if (!title || !venue || title.length > 200 || venue.length > 200 || meeting.length > 200 || url.length > 500) throw new Error('Check the required fields and character limits.');
  const starts = new Date(draft.starts + 'Z');
  if (!draft.starts || !Number.isFinite(starts.getTime())) throw new Error('Enter a valid UTC date and time.');
  if (url) {
    try { if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error(); }
    catch { throw new Error('Enter a valid HTTP or HTTPS ticket URL.'); }
  }
  return { title, venue, starts_at: starts.toISOString(), meeting_point: meeting || null, native_url: url || null };
}
/** Editable form, remounted when a different event is selected. */
function EventForm({ initial, pending, onSave, onCancel }: { initial: Draft; pending: boolean; onSave: (payload: EventRequest) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  function change(field: keyof Draft, value: string) { setDraft(old => ({ ...old, [field]: value })); }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    try { onSave(payloadOf(draft)); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Check the event details.'); }
  }
  return <form className="staff-form" onSubmit={submit}>
    <label>Event title<input required disabled={pending} maxLength={200} value={draft.title} onChange={e => change('title', e.target.value)} /></label>
    <label>Venue<input required disabled={pending} maxLength={200} value={draft.venue} onChange={e => change('venue', e.target.value)} /></label>
    <label>Start date and time (UTC)<input type="datetime-local" step="1" required disabled={pending} value={draft.starts} onChange={e => change('starts', e.target.value)} /></label>
    <label>Meeting point<input disabled={pending} maxLength={200} value={draft.meeting} onChange={e => change('meeting', e.target.value)} /></label>
    <label>Ticket URL<input type="url" disabled={pending} maxLength={500} value={draft.url} onChange={e => change('url', e.target.value)} /></label>
    {error && <p role="alert">{error}</p>}
    <div className="staff-actions">
    <button className="primary-button" type="submit" disabled={pending} aria-busy={pending}>{pending ? 'Saving…' : 'Save event'}</button>
    <button className="secondary-button" type="button" disabled={pending} onClick={onCancel}>Cancel</button></div>
  </form>;
}
/** A page of the event list, including past events for staff management. */
function StaffList({ page, revision, busy, onPage, onEdit, onDelete }: { page: number; revision: number; busy: boolean; onPage: (n: number) => void; onEdit: (e: EventResponse) => void; onDelete: (e: EventResponse) => void }) {
  const load = useCallback((signal: AbortSignal) => getEvents({ page, perPage: PAGE_SIZE }, signal), [page]);
  const { state, retry } = useApiResource(load);
  if (state.status === 'loading') return <ApiStatus status="loading" message="Loading events…" />;
  if (state.status === 'error') return <ApiStatus status="error" message={state.error.message} onRetry={retry} />;
  const { items, total, per_page } = state.data;
  const pages = Math.max(1, Math.ceil(total / per_page));
  return <section className="page-panel" data-revision={revision}>
    <h3>All events ({total})</h3>
    {items.length === 0 && <ApiStatus status="empty" message="No events on this page." />}
    {items.map(event => <article key={event.id} className="staff-event"><div><h4>{event.title}</h4><p>{event.venue} · {toBuddyEvent(event).date}</p></div><div className="staff-actions"><button className="secondary-button" disabled={busy} onClick={() => onEdit(event)}>Edit</button><button className="staff-delete" disabled={busy} onClick={() => onDelete(event)}>Delete</button></div></article>)}
    <div className="staff-actions"><button className="secondary-button" disabled={page <= 1 || busy} onClick={() => onPage(page - 1)}>Previous</button><span>Page {page} of {pages}</span><button className="secondary-button" disabled={page >= pages || busy} onClick={() => onPage(page + 1)}>Next</button></div>
  </section>;
}
export default function StaffEventsPage() {
  const { state, invalidate } = useAuth();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<EventResponse | 'new' | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  if (state.status !== 'authenticated' || state.session.user.role !== 'staff') return null;
  const { token } = state.session;
  /** Execute a single mutation; do not silently retry non-idempotent requests. */
  async function mutate(operation: (signal: AbortSignal) => Promise<unknown>, success: string) {
    if (request.current) return;
    const controller = new AbortController(); request.current = controller;
    setBusy(true); setError(''); setMessage('');
    try {
      await operation(controller.signal);
      if (!controller.signal.aborted) { setEditing(null); setMessage(success); setPage(1); setRevision(n => n + 1); }
    } catch (cause) {
      if (!controller.signal.aborted) {
        if (cause instanceof ApiError && cause.status === 401) invalidate(token);
        else setError(cause instanceof Error ? cause.message : 'Event operation failed.');
      }
    } finally { request.current = null; if (!controller.signal.aborted) setBusy(false); }
  }
  return <main className="main-container">
    <section className="welcome-section"><h2>Staff dashboard</h2><p>Manage Students' Union events.</p></section>
    <StaffStatistics key={revision} token={token} />
    <div className="staff-create-actions">
  <button
    className="primary-button"
    disabled={busy}
    onClick={() => {
      setEditing('new');
      setError('');
      setMessage('');
    }}
  >
    Create event
  </button>
</div>
    {message && <p role="status">{message}</p>}{error && <p className="staff-error" role="alert">{error}</p>}
    {editing && <section className="page-panel staff-editor"><h3>{editing === 'new' ? 'Create event' : 'Edit event'}</h3>
      <EventForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? blank() : fromEvent(editing)} pending={busy} onCancel={() => setEditing(null)} onSave={payload => { void mutate(signal => editing === 'new' ? createEvent(payload, token, signal) : updateEvent(editing.id, payload, token, signal), 'Event saved.'); }} />
    </section>}
    <StaffList key={`${page}:${revision}`} page={page} revision={revision} busy={busy} onPage={setPage} onEdit={event => { setEditing(event); setError(''); setMessage(''); }} onDelete={event => {
      if (window.confirm(`Delete "${event.title}"? Related tickets, groups and opt-ins will also be deleted. This cannot be undone.`)) void mutate(signal => deleteEvent(event.id, token, signal), 'Event deleted.');
    }} />
  </main>;
}
