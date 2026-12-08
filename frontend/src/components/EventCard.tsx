/**
 * Reusable component for displaying a Buddy Finder event.
 */

import { Link } from 'react-router';

import SpotlightCard from './reactbits/SpotlightCard';

interface EventCardProps {
  eventId: number;
  title: string;
  date: string;
  location: string;
}

/**
 * Displays an event and its primary action.
 */
function EventCard({
  eventId,
  title,
  date,
  location,
}: EventCardProps) {
  return (
    // A soft teal light follows the pointer over the card
    <SpotlightCard className="event-card" role="article" theme="light" spotlightColor="#287c78" intensity={0.6}>

      <div className="event-details">
        <h3 className="event-title">{title}</h3>
        <p className="event-date">{date}</p>
        <p className="event-location">{location}</p>
      </div>

      <div className="event-actions">
        <Link
          to={`/events/${eventId}`}
          className="primary-button event-link"
        >
          View event
        </Link>
      </div>

    </SpotlightCard>
  );
}

export default EventCard;