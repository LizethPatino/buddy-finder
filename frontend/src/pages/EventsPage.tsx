
/**
 * Student events dashboard using paginated REST API data.
 */

import { useCallback, useState } from 'react';

import EventCard from '../components/EventCard';
import ApiStatus from '../components/ApiStatus';

import { getEvents, toBuddyEvent } from '../api/eventsApi';
import { useApiResource } from '../hooks/useApiResource';

import BlurText from '../components/reactbits/BlurText';
import './EventsPage.css';

const EVENTS_PER_PAGE = 20;

interface EventResultsProps {
  page: number;
  from: string;
  searchQuery: string;
  onPageChange: (page: number) => void;
}

/**
 * Loads and displays one page of upcoming events.
 */
function EventResults({
  page,
  from,
  searchQuery,
  onPageChange,
}: EventResultsProps) {

  const loadEvents = useCallback(
    async (signal: AbortSignal) => {
      const response = await getEvents(
        {
          from,
          page,
          perPage: EVENTS_PER_PAGE,
        },
        signal
      );

      return {
        ...response,
        items: response.items.map(toBuddyEvent),
      };
    },
    [from, page]
  );

  const { state, retry } = useApiResource(loadEvents);

  if (state.status === 'loading') {
    return (
      <ApiStatus
        status="loading"
        message="Loading events..."
      />
    );
  }

  if (state.status === 'error') {
    return (
      <ApiStatus
        status="error"
        message={state.error.message}
        onRetry={retry}
      />
    );
  }

  const { items, total, per_page } = state.data;

  const filteredEvents = items.filter((event) =>
    event.title.toLowerCase().includes(
      searchQuery.trim().toLowerCase()
    )
  );

  const totalPages = Math.max(
    1,
    Math.ceil(total / per_page)
  );

  return (
    <>
      <p className="event-count" aria-live="polite">
        Showing {filteredEvents.length} of {items.length}
        {' '}events on this page.
        {' '}{total} upcoming events in total.
      </p>

      {filteredEvents.length === 0 ? (
        <ApiStatus
          status="empty"
          message={
            total === 0
              ? 'No upcoming events are available.'
              : 'No matching events on this page.'
          }
        />
      ) : (
        <div className="event-list">
          {filteredEvents.map((event) => (
            <EventCard
              key={event.id}
              eventId={event.id}
              title={event.title}
              date={event.date}
              location={event.location}
            />
          ))}
        </div>
      )}

      {(totalPages > 1 || page > 1) && (
        <nav
          className="events-pagination"
          aria-label="Event pagination"
        >
          <button
            type="button"
            className="secondary-button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </button>

          <span>
            Page {page} of {totalPages}
          </span>

          <button
            type="button"
            className="secondary-button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </>
  );
}

/**
 * Renders the events dashboard and manages search
 * and pagination state.
 */
function EventsPage() {

  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  // Keep the upcoming-events cutoff stable while
  // navigating between result pages.
  const [from] = useState(
    () => new Date().toISOString()
  );

  return (
    <main className="main-container">

      <section className="welcome-section">
        <h2><BlurText text="Find your people before the event starts." delay={60} /></h2>
        <p>Discover events and meet your new buddies.</p>
      </section>

      <div className="dashboard-layout">

        <section className="events-section">
          <h2>Upcoming events</h2>

          <div className="search-toolbar">
            <input
              type="search"
              className="search-input"
              aria-label="Search events on this page"
              placeholder="Search this page..."
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
            />

            <button
              type="button"
              className="secondary-button"
              onClick={() => setSearchQuery('')}
            >
              Clear
            </button>
          </div>

          <EventResults
            key={page}
            page={page}
            from={from}
            searchQuery={searchQuery}
            onPageChange={setPage}
          />
        </section>

        <aside className="dashboard-sidebar">
          <section className="event-card">
            <h3>Your buddy groups</h3>
            <p className="event-location">
              Group information will be available
              after authentication and matching
              are connected.
            </p>
          </section>
        </aside>

      </div>
    </main>
  );
}

export default EventsPage;
