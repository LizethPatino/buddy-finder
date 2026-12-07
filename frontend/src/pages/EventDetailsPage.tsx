
/**
 * Displays event details and allows eligible students
 * to submit interests for buddy group matching.
 */

import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';

import InterestSelector from '../components/InterestSelector';
import ApiStatus from '../components/ApiStatus';
import EventInformation from '../components/EventInformation';

import { getEventById, toBuddyEvent } from '../api/eventsApi';
import { useApiResource } from '../hooks/useApiResource';
import { mockInterests } from '../data/mockInterests';

import type { BuddyEvent } from '../types/event';
import type { EventResponse } from '../types/eventApi';
import type { OptInRequest } from '../types/interest';

import './EventDetailsPage.css';

interface EventDetailsContentProps {
  event: BuddyEvent;
  details: EventResponse;
  hasTicket: boolean;
}

/**
 * Displays event information and the matching interface.
 * Matching remains disabled until API integration is complete.
 */
function EventDetailsContent({
  event,
  details,
  hasTicket,
}: EventDetailsContentProps) {

  const [selectedInterestIds, setSelectedInterestIds] =
    useState<string[]>([]);

  const [submittedRequest, setSubmittedRequest] =
    useState<OptInRequest | null>(null);

  const [isEditing, setIsEditing] = useState(false);

  const isSubmitted =
    submittedRequest !== null && !isEditing;

  /**
   * Adds or removes an interest identifier.
   */
  function handleToggleInterest(interestId: string) {
    setSelectedInterestIds((previous) => {

      if (previous.includes(interestId)) {
        return previous.filter(
          (id) => id !== interestId
        );
      }

      return [...previous, interestId];
    });
  }

  /**
   * Constructs an opt-in request payload.
   * Backend submission will be connected later.
   */
  function handleFindGroup() {

    if (!hasTicket || selectedInterestIds.length === 0) {
      return;
    }

    const payload: OptInRequest = {
      interests: [...selectedInterestIds],
    };

    // Temporary UI demonstration.
    // No HTTP request is sent.
    setSubmittedRequest(payload);
    setIsEditing(false);
  }

  /**
   * Allows the student to edit previously submitted interests.
   */
  function handleEditInterests() {
    setIsEditing(true);
  }

  /**
   * Restores the previous submitted preferences.
   */
  function handleCancelEdit() {
    if (submittedRequest) {
      setSelectedInterestIds([
        ...submittedRequest.interests,
      ]);
    }

    setIsEditing(false);
  }

  /**
   * Clears the demonstration opt-in state.
   * Will eventually call the DELETE opt-in endpoint.
   */
  function handleWithdraw() {
    setSubmittedRequest(null);
    setSelectedInterestIds([]);
    setIsEditing(false);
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

          <span
            className={
              hasTicket
                ? 'event-ticket-status ticket-claimed'
                : 'event-ticket-status ticket-required'
            }
          >
            {hasTicket
              ? 'Ticket claimed'
              : 'Ticket status not verified'}
          </span>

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

        {!hasTicket ? (

          /* Ticket ownership has not been verified */
          <div className="ticket-notice">
              <h3>Matching temporarily unavailable</h3>

              <p>
                A claimed ticket is required before joining
                a buddy group.
              </p>

              <p className="matching-demo-notice">
                Event information is loaded from the API.
                Ticket verification and matching integration
                are pending.
              </p>
            </div>

        ) : (

          /* Student with a claimed ticket */
          <>

            <div className="matching-interests">

              <h3>Pick your interests</h3>

              <p className="matching-description">
                Select the interests that best describe you.
              </p>

              <InterestSelector
                interests={mockInterests}
                selectedInterestIds={selectedInterestIds}
                onToggle={handleToggleInterest}
                disabled={isSubmitted}
              />

            </div>

            <div className="matching-actions">

              {!isSubmitted ? (

                <>

                  <button
                    type="button"
                    className="matching-primary-button"
                    disabled={selectedInterestIds.length === 0}
                    onClick={handleFindGroup}
                  >
                    {isEditing
                      ? 'Save interests'
                      : 'Find my group'}
                  </button>

                  {selectedInterestIds.length === 0 && (
                    <p className="matching-hint">
                      Select at least one interest to continue.
                    </p>
                  )}

                  {isEditing && (
                    <button
                      type="button"
                      className="matching-secondary-button"
                      onClick={handleCancelEdit}
                    >
                      Cancel editing
                    </button>
                  )}

                </>

              ) : (

                <>

                  <div
                    className="matching-feedback"
                    role="status"
                  >

                    <h3>
                      Preferences submitted — demo
                    </h3>

                    <p>
                      Selected interests:
                      {' '}
                      {mockInterests
                        .filter((interest) =>
                          submittedRequest?.interests.includes(
                            interest.id
                          )
                        )
                        .map((interest) => interest.label)
                        .join(', ')}
                    </p>

                    <p>
                      No real group has been created.
                      Matching will become available
                      after backend integration.
                    </p>

                  </div>

                  <button
                    type="button"
                    className="matching-secondary-button"
                    onClick={handleEditInterests}
                  >
                    Edit interests
                  </button>

                  <button
                    type="button"
                    className="matching-withdraw-button"
                    onClick={handleWithdraw}
                  >
                    Withdraw preferences
                  </button>

                </>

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
            Buddy Finder is designed to keep your
            personal contact information private.
          </p>

        </div>

        <p className="matching-demo-notice">
          Ticket verification and buddy matching
          are not available yet.
        </p>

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
}: {
  eventId: number;
}) {

  const loadEvent = useCallback(
    async (signal: AbortSignal) => {
      const response = await getEventById(
        eventId,
        signal
      );

      return {
        event: toBuddyEvent(response),
        details: response,
      };
    },
    [eventId]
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
      hasTicket={false}
    />
  );
}

/**
 * Validates the route parameter before loading an event.
 */
function EventDetailsPage() {

  const { eventId } = useParams();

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

  return (
    <EventDetailsLoader
      key={numericId}
      eventId={numericId}
    />
  );
}

export default EventDetailsPage;
