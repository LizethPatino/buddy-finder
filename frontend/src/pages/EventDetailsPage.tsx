
/**
 * Displays event details and lets students join Buddy Finder:
 * pick interests and get matched into a small group straight away.
 */

import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';

import InterestSelector from '../components/InterestSelector';
import ApiStatus from '../components/ApiStatus';
import EventInformation from '../components/EventInformation';
import GroupCard from '../components/GroupCard';

import { ApiError } from '../api/apiClient';
import { getEventById, toBuddyEvent } from '../api/eventsApi';
import { getMyGroups, getMyTickets, leaveGroup, optIn } from '../api/matchingApi';
import { useAuth } from '../auth/AuthContext';
import { useApiResource } from '../hooks/useApiResource';
import { mockInterests } from '../data/mockInterests';

import type { BuddyEvent } from '../types/event';
import type { EventResponse } from '../types/eventApi';
import type { Group } from '../types/matching';

import './EventDetailsPage.css';

interface EventDetailsContentProps {
  event: BuddyEvent;
  details: EventResponse;
  initialGroup: Group | null;
  hasTicket: boolean;
  token: string;
}

/**
 * Displays event information and the matching panel.
 * Without a ticket the student is told straight away (the API also refuses with a 403).
 */
function EventDetailsContent({
  event,
  details,
  initialGroup,
  hasTicket,
  token,
}: EventDetailsContentProps) {

  const { invalidate } = useAuth();

  const [selectedInterestIds, setSelectedInterestIds] =
    useState<string[]>([]);

  const [group, setGroup] = useState<Group | null>(initialGroup);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  /**
   * Adds or removes an interest identifier.
   */
  function handleToggleInterest(interestId: string) {
    setSelectedInterestIds((previous) =>
      previous.includes(interestId)
        ? previous.filter((id) => id !== interestId)
        : [...previous, interestId]
    );
  }

  /**
   * Sends the chosen interests and shows the group the API puts the student in.
   */
  async function handleFindGroup() {
    if (busy || selectedInterestIds.length === 0) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      setGroup(await optIn(details.id, selectedInterestIds, token));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        invalidate(token);
      } else {
        // 403 no ticket, 409 already joined: the API message says what happened
        setError(cause instanceof Error ? cause.message : 'Could not join Buddy Finder.');
      }
    } finally {
      setBusy(false);
    }
  }

    /**
   * Leaves the group, so the student can pick interests and join again.
   */
  async function handleLeaveGroup() {
    if (busy || !window.confirm('Leave this group? You can join again later.')) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      await leaveGroup(details.id, token);
      setGroup(null);
      setSelectedInterestIds([]);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        invalidate(token);
      } else {
        setError(cause instanceof Error ? cause.message : 'Could not leave the group.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="main-container">

      {/* Event information */}
      <section className="event-detail-hero">

        <Link
          to="/events"
          className="event-detail-back"
        >
          ← My events
        </Link>

        <div className="event-detail-header">

          {group ? (
            <span className="event-ticket-status ticket-claimed">
              In a buddy group
            </span>
          ) : hasTicket ? (
            <span className="event-ticket-status ticket-claimed">
              Ticket claimed
            </span>
          ) : (
            <span className="event-ticket-status ticket-required">
              No ticket yet
            </span>
          )}

          <h2>{event.title}</h2>

          <div className="event-detail-meta">

            <p>
              <strong>Date:</strong> {event.date}
            </p>

            <p>
              <strong>Location:</strong> {event.location}
            </p>

          </div>

        </div>

      </section>

      <EventInformation event={details} />

      {/* Matching panel */}
      <section
        className="matching-panel"
        aria-labelledby="matching-heading"
      >

        <div className="matching-intro">

          <h2 id="matching-heading">
            Going alone?
          </h2>

          <p>
            We'll help you find a small group of students
            going to the same event with similar interests.
          </p>

        </div>

        {group ? (

          /* Already matched: show the group */
          <div className="matching-actions">
            <GroupCard group={group} />
              <Link to="/groups" className="matching-secondary-button">
                See all my groups
              </Link>
              <button
                type="button"
                className="matching-withdraw-button"
                disabled={busy}
                aria-busy={busy}
                onClick={() => void handleLeaveGroup()}
              >
                {busy ? 'Leaving...' : 'Leave group'}
              </button>
              {error && (
                <p className="matching-hint" role="alert">
                  {error}
                </p>
              )}
          </div>

        ) : (

          /* Not matched yet: pick interests */
          <>

            <div className="matching-interests">

              <h3>Pick your interests</h3>

              <p className="matching-description">
                Select the interests that best describe you.
              </p>

              {!hasTicket && (
                <div className="ticket-notice" role="status">
                  <h3>You need a ticket first</h3>
                  <p>
                    Claim a ticket for this event on the Students' Union
                    website, then come back here to find your group.
                  </p>
                </div>
              )}

              <InterestSelector
                interests={mockInterests}
                selectedInterestIds={selectedInterestIds}
                onToggle={handleToggleInterest}
                disabled={busy || !hasTicket}
              />

            </div>

            <div className="matching-actions">

              <button
                type="button"
                className="matching-primary-button"
                disabled={busy || selectedInterestIds.length === 0}
                aria-busy={busy}
                onClick={() => void handleFindGroup()}
              >
                {busy ? 'Finding your group...' : 'Find my group'}
              </button>

              {hasTicket && selectedInterestIds.length === 0 && (
                <p className="matching-hint">
                  Select at least one interest to continue.
                </p>
              )}

              {error && (
                <p className="matching-hint" role="alert">
                  {error}
                </p>
              )}

            </div>

          </>

        )}

        {/* Privacy information */}
        <div className="matching-privacy">

          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
            <path d="m9 12 2 2 4-4" />
          </svg>

          <p>
            Your group sees only your first name and interests,
            never your email.
          </p>

        </div>

      </section>

    </main>
  );
}

/**
 * Retrieves an event using the route parameter.
 * Handles unknown event IDs.
 */

/**
 * Loads event details from the REST API.
 */
function EventDetailsLoader({
  eventId,
  token,
}: {
  eventId: number;
  token: string;
}) {

  const loadEvent = useCallback(
    async (signal: AbortSignal) => {
      const [response, groups, tickets] = await Promise.all([
        getEventById(eventId, signal),
        getMyGroups(token, signal),
        getMyTickets(token, signal),
      ]);

      return {
        event: toBuddyEvent(response),
        details: response,
        group: groups.find((group) => group.event.id === eventId) ?? null,
        hasTicket: tickets.some((ticket) => ticket.event.id === eventId),
      };
    },
    [eventId, token]
  );

  const { state, retry } = useApiResource(loadEvent);

  if (state.status === 'loading') {
    return (
      <main className="main-container">
        <ApiStatus
          status="loading"
          message="Loading event details..."
        />
      </main>
    );
  }

  if (state.status === 'error') {
    const notFound = state.error.status === 404;

    return (
      <main className="main-container">
        <section className="page-panel">

          <h2>
            {notFound
              ? 'Event not found'
              : 'Unable to load event'}
          </h2>

          <ApiStatus
            status="error"
            message={
              notFound
                ? 'The requested event is unavailable.'
                : state.error.message
            }
            onRetry={notFound ? undefined : retry}
          />

          <Link to="/events" className="back-link">
            ← Back to events
          </Link>

        </section>
      </main>
    );
  }

  return (
    <EventDetailsContent
      key={state.data.event.id}
      event={state.data.event}
      details={state.data.details}
      initialGroup={state.data.group}
      hasTicket={state.data.hasTicket}
      token={token}
    />
  );
}

/**
 * Validates the route parameter before loading an event.
 */
function EventDetailsPage() {

  const { eventId } = useParams();
  const { state } = useAuth();

  const numericId = Number(eventId);

  const validId =
    /^\d+$/.test(eventId ?? '') &&
    Number.isSafeInteger(numericId) &&
    numericId > 0;

  if (!validId) {
    return (
      <main className="main-container">
        <section className="page-panel">
          <h2>Event not found</h2>
          <p>Invalid event identifier.</p>

          <Link to="/events" className="back-link">
            ← Back to events
          </Link>
        </section>
      </main>
    );
  }

  if (state.status !== 'authenticated') {
    return null;
  }

  return (
    <EventDetailsLoader
      key={numericId}
      eventId={numericId}
      token={state.session.token}
    />
  );
}

export default EventDetailsPage;
