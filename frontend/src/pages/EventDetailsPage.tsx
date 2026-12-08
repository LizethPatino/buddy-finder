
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
import { getInterests, getMyGroups, getMyTickets, leaveGroup, optIn } from '../api/matchingApi';
import { useAuth } from '../auth/AuthContext';
import { useApiResource } from '../hooks/useApiResource';
import { safeExternalUrl } from '../utils/safeExternalUrl';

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
 * Ticket ownership controls eligibility; the API independently enforces it.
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
  const [action, setAction] = useState<'join' | 'leave' | 'refresh' | null>(null);
  const busy = action !== null;
  const { state: interestsState, retry: retryInterests } = useApiResource(getInterests);
  const availableInterests = interestsState.status === 'success' ? interestsState.data : [];
  const validSelection = selectedInterestIds.filter((id) => availableInterests.some((interest) => interest.id === id));
  const [error, setError] = useState('');
  const ticketUrl = safeExternalUrl(details.native_url);

  /**
   * Adds or removes an interest identifier.
   */
  function handleToggleInterest(interestId: string) {
    if (!hasTicket || busy) return;
    setSelectedInterestIds((previous) =>
      previous.includes(interestId)
        ? previous.filter((id) => id !== interestId)
        : [...previous, interestId]
    );
  }

  /** Synchronises the local group with the server without repeating a write. */
  async function reloadGroup() {
    const groups = await getMyGroups(token);
    const current = groups.find((item) => item.event.id === details.id) ?? null;
    setGroup(current);
    return current;
  }

  function reportError(cause: unknown, fallback: string) {
    if (cause instanceof ApiError && cause.status === 401) invalidate(token);
    else setError(cause instanceof Error ? cause.message : fallback);
  }

  /** Sends the chosen interests and restores an existing group on a conflict. */
  async function handleFindGroup() {
    if (busy || !hasTicket || interestsState.status !== 'success' || validSelection.length === 0) return;
    setAction('join');
    setError('');
    try {
      setGroup(await optIn(details.id, validSelection, token));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        try {
          if (!(await reloadGroup())) reportError(cause, 'Could not find your existing group.');
        } catch (refreshError) {
          reportError(refreshError, 'Could not refresh your group.');
        }
      } else {
        reportError(cause, 'Could not join Buddy Finder.');
      }
    } finally {
      setAction(null);
    }
  }

  /** Leaves the group after confirmation; the ticket is retained by the server. */
  async function handleLeaveGroup() {
    if (busy || !window.confirm('Leave this group? You can join again later.')) return;
    setAction('leave');
    setError('');
    try {
      await leaveGroup(details.id, token);
      setGroup(null);
      setSelectedInterestIds([]);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        try {
          if (await reloadGroup()) reportError(cause, 'Could not leave the group.');
          else setSelectedInterestIds([]);
        } catch (refreshError) {
          reportError(refreshError, 'Could not refresh your group.');
        }
      } else {
        reportError(cause, 'Could not leave the group.');
      }
    } finally {
      setAction(null);
    }
  }

  /** Refreshes group readiness and members on demand. */
  async function handleRefreshGroup() {
    if (busy) return;
    setAction('refresh');
    setError('');
    try {
      if (!(await reloadGroup())) setSelectedInterestIds([]);
    } catch (cause) {
      reportError(cause, 'Could not refresh the group.');
    } finally {
      setAction(null);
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

      {/* Two columns on desktop: finding a group first, then what to know before going */}
      <div className="event-layout">

      {/* Matching panel */}
      <section
        className="matching-panel"
        aria-labelledby="matching-heading"
      >

        <div className="matching-intro">

          <h2 id="matching-heading" className="section-title">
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
            <GroupCard group={group} showMeetingPoint={false} />
            <div className="group-actions">
              <button type="button" className="matching-secondary-button" disabled={busy} aria-busy={action === 'refresh'} onClick={() => void handleRefreshGroup()}>
                {action === 'refresh' ? 'Refreshing...' : 'Refresh group'}
              </button>
              <Link to="/groups" className="matching-secondary-button">See all my groups</Link>
            </div>
            <button type="button" className="leave-group-link" disabled={busy} aria-busy={action === 'leave'} onClick={() => void handleLeaveGroup()}>
              {action === 'leave' ? 'Leaving...' : 'Leave this group'}
            </button>
            {error && <p className="matching-hint" role="alert">{error}</p>}
          </div>

        ) : !hasTicket ? (

          /* No ticket: one clear next step */
          <div className="ticket-notice" role="status">
            <h3>You need a ticket first</h3>
            <p>
              Get your ticket on the Students' Union website. Once it's yours,
              come back and refresh this page to find your group.
            </p>
            {ticketUrl && (
              <a href={ticketUrl} target="_blank" rel="noopener noreferrer" className="primary-button ticket-notice-button">
                Get your ticket ↗
              </a>
            )}
          </div>

        ) : (

          /* Ticket, no group yet: pick interests */
          <>

            <div className="matching-interests">

              <h3>Pick your interests</h3>

              <p className="matching-description">
                Select the interests that best describe you.
              </p>

              {interestsState.status === 'loading' ? (
                <ApiStatus status="loading" message="Loading interests..." />
              ) : interestsState.status === 'error' ? (
                <ApiStatus status="error" message={interestsState.error.message} onRetry={retryInterests} />
              ) : availableInterests.length === 0 ? (
                <ApiStatus status="empty" message="No interests are available right now." />
              ) : (
                <InterestSelector interests={availableInterests} selectedInterestIds={validSelection} onToggle={handleToggleInterest} disabled={busy} />
              )}

            </div>

            <div className="matching-actions">

              <button
                type="button"
                className="matching-primary-button"
                disabled={busy || interestsState.status !== 'success' || validSelection.length === 0}
                aria-busy={action === 'join'}
                onClick={() => void handleFindGroup()}
              >
                {action === 'join' ? 'Finding your group...' : 'Find my group'}
              </button>

              {interestsState.status === 'success' && availableInterests.length > 0 && validSelection.length === 0 && (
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

      <EventInformation event={details} />

      </div>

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

  const { invalidate } = useAuth();
  const loadEvent = useCallback(
    async (signal: AbortSignal) => {
      try {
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
      } catch (cause) {
        if (!signal.aborted && cause instanceof ApiError && cause.status === 401) invalidate(token);
        throw cause;
      }
    },
    [eventId, token, invalidate]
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
      key={`${numericId}-${state.session.token}`}
      eventId={numericId}
      token={state.session.token}
    />
  );
}

export default EventDetailsPage;
