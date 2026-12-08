/** Staff dashboard: statistics, the event list with readiness checks, and create/edit/duplicate/delete. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getAdminStats } from '../api/adminApi';
import { ApiError } from '../api/apiClient';
import { createEvent, deleteEvent, getEvents, updateEvent } from '../api/eventsApi';
import { useAuth } from '../auth/AuthContext';
import ApiStatus from '../components/ApiStatus';
import StaffEventEditor, { type EditorMode } from '../components/StaffEventEditor';
import StaffStatistics from '../components/StaffStatistics';
import { useApiResource } from '../hooks/useApiResource';
import type { EventStats } from '../types/admin';
import type { EventRequest, EventResponse } from '../types/eventApi';
import './StaffEventsPage.css';

type Tab = 'upcoming' | 'past' | 'all';

const LONDON = 'Europe/London';
const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: LONDON });
const dayFmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', timeZone: LONDON });
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: LONDON });
const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: LONDON });
const todayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: LONDON });
const dateKey = new Intl.DateTimeFormat('en-CA', { timeZone: LONDON }); // YYYY-MM-DD

/** All events, every page. shortcut: loads up to 1,000 events in the browser; page on the server if there are ever more. */
async function loadAllEvents(signal: AbortSignal): Promise<EventResponse[]> {
  const events: EventResponse[] = [];
  for (let page = 1; page <= 10; page++) {
    const result = await getEvents({ page, perPage: 100 }, signal);
    events.push(...result.items);
    if (events.length >= result.total || result.items.length === 0) break;
  }
  return events;
}

/** "Today", "Tomorrow", "In 3 days" or "Past", by London calendar day. */
function whenLabel(startsAt: string, now: Date): { text: string; tone: 'soon' | 'later' | 'past' } {
  if (new Date(startsAt) < now) return { text: 'Past', tone: 'past' };
  const days = Math.round((Date.parse(dateKey.format(new Date(startsAt))) - Date.parse(dateKey.format(now))) / 86_400_000);
  if (days === 0) return { text: 'Today', tone: 'soon' };
  if (days === 1) return { text: 'Tomorrow', tone: 'soon' };
  return { text: `In ${days} days`, tone: days <= 7 ? 'soon' : 'later' };
}

/** What students would miss for this event. */
function readinessIssues(event: EventResponse): string[] {
  const issues: string[] = [];
  if (!event.native_url) issues.push('No ticket link');
  if (event.latitude === null) issues.push('Not on the map');
  if (!event.meeting_point) issues.push('No meeting point');
  return issues;
}

/** Greeting by London time of day. */
function greeting(now: Date): string {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: LONDON }).format(now));
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

/** One event in the list. */
function EventRow({ event, stats, now, busy, onEdit, onDuplicate, onDelete }: {
  event: EventResponse; stats?: EventStats; now: Date; busy: boolean;
  onEdit: () => void; onDuplicate: () => void; onDelete: () => void;
}) {
  const start = new Date(event.starts_at);
  const when = whenLabel(event.starts_at, now);
  const issues = when.tone === 'past' ? [] : readinessIssues(event);
  return (
    <article className={`staff-row${when.tone === 'past' ? ' staff-row-past' : ''}`}>
      <div className="staff-date" aria-hidden="true">
        <span>{monthFmt.format(start)}</span>
        <strong>{dayFmt.format(start)}</strong>
        <span>{timeFmt.format(start)}</span>
      </div>

      <div className="staff-row-main">
        <div className="staff-row-title">
          <h4>{event.title}</h4>
          <span className={`staff-pill staff-pill-${when.tone}`}>{when.text}</span>
        </div>
        <p className="staff-row-meta">
          {weekdayFmt.format(start)} {timeFmt.format(start)} · {event.venue}
        </p>
        {issues.length > 0 ? (
          <ul className="staff-issues" aria-label="Missing details">
            {issues.map(issue => <li key={issue}>{issue}</li>)}
          </ul>
        ) : when.tone !== 'past' && <p className="staff-ready">Ready for students</p>}
      </div>

      <dl className="staff-row-stats">
        <div><dt>Tickets</dt><dd>{stats?.ticket_count ?? '–'}</dd></div>
        <div><dt>Opt-ins</dt><dd>{stats?.optin_count ?? '–'}</dd></div>
        <div className={stats?.looking_count ? 'staff-row-stat-alert' : ''}><dt>Looking</dt><dd>{stats?.looking_count ?? '–'}</dd></div>
        <div><dt>Groups</dt><dd>{stats?.group_count ?? '–'}</dd></div>
      </dl>

      <div className="staff-row-actions">
        <button type="button" className="secondary-button" disabled={busy} onClick={onEdit}>Edit</button>
        <button type="button" className="secondary-button" disabled={busy} onClick={onDuplicate}>Duplicate</button>
        <button type="button" className="staff-delete" disabled={busy} onClick={onDelete}>Delete</button>
      </div>
    </article>
  );
}

/** "Are you sure?" with what will be lost, using a native modal <dialog>. */
function ConfirmDelete({ event, stats, pending, onConfirm, onCancel }: {
  event: EventResponse; stats?: EventStats; pending: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  const loses = stats && (stats.ticket_count || stats.optin_count || stats.group_count)
    ? `${stats.ticket_count} ticket${stats.ticket_count === 1 ? '' : 's'}, ${stats.optin_count} opt-in${stats.optin_count === 1 ? '' : 's'} and ${stats.group_count} buddy group${stats.group_count === 1 ? '' : 's'} will be deleted with it.`
    : 'Nobody has a ticket or a group for it yet.';
  return (
    <dialog ref={dialog} className="staff-confirm" aria-labelledby="staff-confirm-title" onCancel={e => { e.preventDefault(); if (!pending) onCancel(); }}>
      <h3 id="staff-confirm-title">Delete “{event.title}”?</h3>
      <p>{loses}</p>
      <p>This can’t be undone.</p>
      <div className="staff-confirm-actions">
        <button type="button" className="secondary-button" onClick={onCancel} disabled={pending} autoFocus>Keep event</button>
        <button type="button" className="staff-delete staff-delete-solid" onClick={onConfirm} disabled={pending} aria-busy={pending}>
          {pending ? 'Deleting…' : 'Delete event'}
        </button>
      </div>
    </dialog>
  );
}

export default function StaffEventsPage() {
  const { state, invalidate } = useAuth();
  const token = state.status === 'authenticated' ? state.session.token : '';
  const name = state.status === 'authenticated' ? state.session.user.name : '';

  const loadEvents = useCallback((signal: AbortSignal) => loadAllEvents(signal), []);
  const loadStats = useCallback((signal: AbortSignal) => getAdminStats(token, signal), [token]);
  const events = useApiResource(loadEvents);
  const stats = useApiResource(loadStats);

  const [tab, setTab] = useState<Tab>('upcoming');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<EditorMode | null>(null);
  const [deleting, setDeleting] = useState<EventResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [toast, setToast] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  // A stale or revoked token: sign out instead of showing errors
  useEffect(() => {
    for (const s of [events.state, stats.state]) {
      if (s.status === 'error' && s.error.status === 401) invalidate(token);
    }
  }, [events.state, stats.state, invalidate, token]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const statsById = useMemo(() => {
    const map = new Map<number, EventStats>();
    if (stats.state.status === 'success') for (const s of stats.state.data.events) map.set(s.event_id, s);
    return map;
  }, [stats.state]);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- "now" refreshes whenever the events reload
  const now = useMemo(() => new Date(), [events.state]);
  const all = useMemo(() => (events.state.status === 'success' ? events.state.data : []), [events.state]);
  const upcoming = all.filter(e => new Date(e.starts_at) >= now);
  const past = all.filter(e => new Date(e.starts_at) < now).reverse(); // most recent first
  const needsAttention = upcoming.filter(e => readinessIssues(e).length > 0).length;
  const listed = (tab === 'upcoming' ? upcoming : tab === 'past' ? past : all).filter(e => {
    const q = search.trim().toLowerCase();
    return !q || e.title.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q);
  });

  if (state.status !== 'authenticated' || state.session.user.role !== 'staff') return null;

  /** Run one change, then reload events and statistics. Non-idempotent requests are never retried. */
  async function mutate(operation: (signal: AbortSignal) => Promise<unknown>, success: string, onDone: () => void) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setSaveError('');
    try {
      await operation(controller.signal);
      if (controller.signal.aborted) return;
      onDone();
      setToast(success);
      events.retry();
      stats.retry();
    } catch (cause) {
      if (controller.signal.aborted) return;
      if (cause instanceof ApiError && cause.status === 401) invalidate(token);
      else setSaveError(cause instanceof Error ? cause.message : 'Something went wrong. Try again.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function save(payload: EventRequest) {
    if (!editor) return;
    const isEdit = editor.kind === 'edit';
    void mutate(
      signal => (editor.kind === 'edit' ? updateEvent(editor.event.id, payload, token, signal) : createEvent(payload, token, signal)),
      isEdit ? `Saved “${payload.title}”.` : `Created “${payload.title}”.`,
      () => setEditor(null),
    );
  }

  function confirmDelete() {
    if (!deleting) return;
    const { id, title } = deleting;
    void mutate(signal => deleteEvent(id, token, signal), `Deleted “${title}”.`, () => setDeleting(null));
  }

  function openEditor(mode: EditorMode) {
    setSaveError('');
    setEditor(mode);
  }

  const tabs: [Tab, string, number][] = [['upcoming', 'Upcoming', upcoming.length], ['past', 'Past', past.length], ['all', 'All', all.length]];

  return (
    <main className="main-container staff-dashboard">
      <header className="staff-header">
        <div>
          <p className="staff-eyebrow">Students’ Union staff · {todayFmt.format(new Date())}</p>
          <h2>{greeting(new Date())}, {name.split(' ')[0]}</h2>
          <p className="staff-header-sub">
            {events.state.status === 'success'
              ? `${upcoming.length} upcoming event${upcoming.length === 1 ? '' : 's'}${needsAttention ? `, ${needsAttention} missing details` : ', all ready for students'}.`
              : 'Manage Students’ Union events.'}
          </p>
        </div>
        <button type="button" className="primary-button staff-new" disabled={busy} onClick={() => openEditor({ kind: 'new' })}>
          <span aria-hidden="true">+</span> New event
        </button>
      </header>

      <StaffStatistics state={stats.state} onRefresh={stats.retry} />

      <section className="page-panel staff-manager" aria-labelledby="staff-events-heading">
        <div className="staff-toolbar">
          <h3 id="staff-events-heading">Events</h3>
          <div className="staff-tabs" role="tablist" aria-label="Show events">
            {tabs.map(([id, label, count]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={`staff-tab${tab === id ? ' staff-tab-active' : ''}`} onClick={() => setTab(id)}>
                {label} <span className="staff-tab-count">{count}</span>
              </button>
            ))}
          </div>
          <input type="search" className="staff-search" placeholder="Search title or venue" aria-label="Search events" value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {events.state.status === 'loading' && <ApiStatus status="loading" message="Loading events…" />}
        {events.state.status === 'error' && <ApiStatus status="error" message={events.state.error.message} onRetry={events.retry} />}
        {events.state.status === 'success' && (listed.length === 0 ? (
          <div className="staff-empty">
            <p>{search ? `No events match “${search}”.` : tab === 'past' ? 'No past events yet.' : 'No upcoming events.'}</p>
            {!search && tab !== 'past' && <button type="button" className="primary-button" onClick={() => openEditor({ kind: 'new' })}>Create the first one</button>}
          </div>
        ) : (
          <div className="staff-list" role="tabpanel">
            {listed.map(event => (
              <EventRow
                key={event.id}
                event={event}
                stats={statsById.get(event.id)}
                now={now}
                busy={busy}
                onEdit={() => openEditor({ kind: 'edit', event })}
                onDuplicate={() => openEditor({ kind: 'duplicate', event })}
                onDelete={() => { setSaveError(''); setDeleting(event); }}
              />
            ))}
          </div>
        ))}
      </section>

      {editor && (
        <StaffEventEditor
          key={editor.kind === 'new' ? 'new' : `${editor.kind}-${editor.event.id}`}
          mode={editor}
          pending={busy}
          serverError={saveError}
          onSave={save}
          onClose={() => setEditor(null)}
        />
      )}

      {deleting && (
        <ConfirmDelete event={deleting} stats={statsById.get(deleting.id)} pending={busy} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
      )}

      {deleting && saveError && <p className="staff-error" role="alert">{saveError}</p>}

      <div className="staff-toast-region" role="status" aria-live="polite">
        {toast && <p className="staff-toast">{toast}</p>}
      </div>
    </main>
  );
}
