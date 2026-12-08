/** Live statistics for staff. The page loads them once and shares them with the event list. */
import type { ApiState } from '../hooks/useApiResource';
import type { AdminStats } from '../types/admin';
import ApiStatus from './ApiStatus';
import './StaffStatistics.css';

const eventDate = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/London',
});

/** Totals cards, a take-up rate, and the per-event table (folded away by default). */
export default function StaffStatistics({ state, onRefresh }: { state: ApiState<AdminStats>; onRefresh: () => void }) {
  return (
    <section className="page-panel staff-statistics" aria-labelledby="staff-statistics-heading" aria-busy={state.status === 'loading'}>
      <header className="staff-statistics-header">
        <div>
          <h3 id="staff-statistics-heading">Event statistics</h3>
          <p>Participation across all events, including past events.</p>
        </div>
        <button type="button" className="secondary-button" onClick={onRefresh} disabled={state.status === 'loading'} aria-busy={state.status === 'loading'}>
          {state.status === 'loading' ? 'Loading…' : 'Refresh'}
        </button>
      </header>
      {state.status === 'loading' && <ApiStatus status="loading" message="Loading event statistics…" />}
      {state.status === 'error' && <ApiStatus status="error" message={state.error.message} onRetry={onRefresh} />}
      {state.status === 'success' && (() => {
        const { totals, events } = state.data;
        // Share of ticket holders who opted in to Buddy Finder
        const takeUp = totals.tickets ? Math.round((totals.optins / totals.tickets) * 100) : 0;
        return (
          <>
            <dl className="staff-statistics-totals">
              {([
                ['Events', totals.events.toLocaleString('en-GB'), ''],
                ['Tickets claimed', totals.tickets.toLocaleString('en-GB'), ''],
                ['Matching opt-ins', totals.optins.toLocaleString('en-GB'), ''],
                ['Still looking', totals.looking.toLocaleString('en-GB'), totals.looking ? 'staff-statistic-alert' : ''],
                ['Buddy groups', totals.groups.toLocaleString('en-GB'), ''],
                ['Ticket holders using Buddy Finder', `${takeUp}%`, 'staff-statistic-rate'],
              ] as const).map(([label, value, extra]) => (
                <div className={`staff-statistic ${extra}`} key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {events.length === 0 ? (
              <ApiStatus status="empty" message="No events to report yet." />
            ) : (
              <details className="staff-statistics-details">
                <summary>Participation by event</summary>
                <div className="staff-statistics-table" role="region" aria-label="Event participation statistics" tabIndex={0}>
                  <table>
                    <caption>Participation by event (London time)</caption>
                    <thead>
                      <tr><th scope="col">Event</th><th scope="col">Tickets</th><th scope="col">Opt-ins</th><th scope="col">Still looking</th><th scope="col">Groups</th></tr>
                    </thead>
                    <tbody>
                      {events.map(event => (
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
              </details>
            )}
          </>
        );
      })()}
    </section>
  );
}
