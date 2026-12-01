
/**
 * Displays event details and allows eligible students
 * to submit interests for buddy group matching.
 */

import { useState } from 'react';
import { Link, useParams } from 'react-router';

import InterestSelector from '../components/InterestSelector';

import { mockEvents } from '../data/mockEvents';
import { mockInterests } from '../data/mockInterests';
import { mockClaimedEventIds } from '../data/mockTickets';

import type { BuddyEvent } from '../types/event';
import type { OptInRequest } from '../types/interest';

import './EventDetailsPage.css';

interface EventDetailsContentProps {
  event: BuddyEvent;
}

/**
 * Displays event information and manages demonstration
 * ticket eligibility and interest submission.
 */
function EventDetailsContent({
  event,
}: EventDetailsContentProps) {

  const [selectedInterestIds, setSelectedInterestIds] =
    useState<string[]>([]);

  const [submittedRequest, setSubmittedRequest] =
    useState<OptInRequest | null>(null);

  const [isEditing, setIsEditing] = useState(false);

  const hasTicket =
    mockClaimedEventIds.includes(event.id);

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
              ? 'Ticket claimed · Demo'
              : 'Ticket required · Demo'}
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

          /* Student without a claimed ticket */
          <div className="ticket-notice">
            <h3>Ticket required</h3>

            <p>
              You must claim a ticket for this event
              before joining a buddy group.
            </p>

            <p>
              Ticket integration will be available
              after the backend is connected.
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
          UI preview only. Ticket and matching data
          are simulated.
        </p>

      </section>

    </main>
  );
}

/**
 * Retrieves an event using the route parameter.
 * Handles unknown event IDs.
 */
function EventDetailsPage() {

  const { eventId } = useParams();

  const event = mockEvents.find(
    (item) => String(item.id) === eventId
  );

  if (!event) {
    return (
      <main className="main-container">

        <section className="page-panel">

          <h2>Event not found</h2>

          <p>
            The requested event is unavailable.
          </p>

          <Link to="/events" className="back-link">
            ← Back to events
          </Link>

        </section>

      </main>
    );
  }

  return (
    <EventDetailsContent
      key={event.id}
      event={event}
    />
  );
}

export default EventDetailsPage;
