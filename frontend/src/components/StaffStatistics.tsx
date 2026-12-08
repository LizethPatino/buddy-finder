/** Live statistics for staff, independent of the event editor. */
import { useCallback, useEffect } from 'react';
import { getAdminStats } from '../api/adminApi';
import { useAuth } from '../auth/AuthContext';
import { useApiResource } from '../hooks/useApiResource';
import ApiStatus from './ApiStatus';
import './StaffStatistics.css';

const eventDate = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/London',
});

/** Retrieve staff-only counts, with independent loading and retry controls. */
export default function StaffStatistics({ token }: { token: string }) {
  const { invalidate } = useAuth();
  const load = useCallback((signal: AbortSignal) => getAdminStats(token, signal), [token]);
  const { state, retry } = useApiResource(load);

  useEffect(() => {
    if (state.status === 'error' && state.error.status === 401) invalidate(token);
  }, [state, invalidate, token]);

  return (
    <section className="page-panel staff-statistics" aria-labelledby="staff-statistics-heading" aria-busy={state.status === 'loading'}>
      <header className="staff-statistics-header">
        <div>
          <h3 id="staff-statistics-heading">Event statistics</h3>
          <p>Participation across all events, including past events.</p>
        </div>
        <button type="button" className="secondary-button" onClick={retry} disabled={state.status === 'loading'}>
          {state.status === 'loading' ? 'Loading…' : 'Refresh statistics'}
        </button>
      </header>
      {state.status === 'loading' && <ApiStatus status="loading" message="Loading event statistics…" />}
      {state.status === 'error' && <ApiStatus status="error" message={state.error.message} onRetry={retry} />}
      {state.status === 'success' && (
        <>
          <dl className="staff-statistics-totals">
            {([
              ['Events', state.data.totals.events],
              ['Tickets claimed', state.data.totals.tickets],
              ['Matching opt-ins', state.data.totals.optins],
              ['Still looking', state.data.totals.looking],
              ['Buddy groups', state.data.totals.groups],
            ] as const).map(([label, count]) => (
              <div className="staff-statistic" key={label}>
                <dt>{label}</dt>
                <dd>{count.toLocaleString('en-GB')}</dd>
              </div>
            ))}
          </dl>
          {state.data.events.length === 0 ? (
            <ApiStatus status="empty" message="No events to report yet." />
          ) : (
            <div className="staff-statistics-table" role="region" aria-label="Event participation statistics" tabIndex={0}>
              <table>
                <caption>Participation by event (London time)</caption>
                <thead>
                  <tr><th scope="col">Event</th><th scope="col">Tickets</th><th scope="col">Opt-ins</th><th scope="col">Still looking</th><th scope="col">Groups</th></tr>
                </thead>
                <tbody>
                  {state.data.events.map(event => (
                    <tr key={event.event_id}>
                      <th scope="row">
                        {event.title}
                        <time dateTime={event.starts_at}>{eventDate.format(new Date(event.starts_at))}</time>
                      </th>
                      <td>{event.ticket_count.toLocaleString('en-GB')}</td>
                      <td>{event.optin_count.toLocaleString('en-GB')}</td>
                      <td>{event.looking_count.toLocaleString('en-GB')}</td>
                      <td>{event.group_count.toLocaleString('en-GB')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
