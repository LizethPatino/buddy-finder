/** Displays a real buddy group and its readiness, event and members. */
import { Link } from 'react-router';
import { interestLabel } from '../data/interestLabels';
import type { Group } from '../types/matching';
import './GroupCard.css';

const READY_SIZE = 3;
const MAX_SIZE = 4;
const eventDate = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/London',
});

interface GroupCardProps {
  group: Group;
  showEventLink?: boolean;
  /** Off on the event page, where the side column already shows it. */
  showMeetingPoint?: boolean;
}

/** Shared card for the event details and My Groups pages. */
function GroupCard({ group, showEventLink = false, showMeetingPoint = true }: GroupCardProps) {
  const memberCount = group.members.length;
  return (
    <article className="buddy-card" aria-label={`Group for ${group.event.title}`}>
      <header className="buddy-card-header">
        <span className={`buddy-card-status ${group.ready ? 'buddy-card-ready' : 'buddy-card-forming'}`} role="status">
          {group.ready ? 'Your group is ready' : 'Group forming'}
        </span>
        <h3>{showEventLink ? <Link to={`/events/${group.event.id}`}>{group.event.title}</Link> : 'Meet your buddies'}</h3>
        {showEventLink && (
          <p>{eventDate.format(new Date(group.event.starts_at))} (UK time) · {group.event.venue}</p>
        )}
      </header>
      <section className="buddy-card-capacity" aria-label="Group capacity">
        <p><strong>{memberCount} / {MAX_SIZE} members</strong></p>
        <progress value={Math.min(memberCount, MAX_SIZE)} max={MAX_SIZE} aria-label="Group capacity" />
        <p>{group.ready ? 'Your group has enough members to meet.' : `Waiting for ${Math.max(0, READY_SIZE - memberCount)} more ${READY_SIZE - memberCount === 1 ? 'buddy' : 'buddies'} to be ready.`}</p>
      </section>
      <ul className="buddy-card-members" aria-label="Group members">
        {group.members.map((member, index) => (
          <li key={`${member.name}-${index}`}>
            <span className="buddy-card-avatar" aria-hidden="true">{member.name.charAt(0).toUpperCase() || '?'}</span>
            <div className="buddy-card-member-info">
              <strong>{member.name}{member.is_me && ' (you)'}</strong>
              <div className="buddy-card-interests">
                {member.interests.length ? member.interests.map((id, i) => (
                  <span key={`${id}-${i}`}>{interestLabel(id)}</span>
                )) : <span>No interests listed</span>}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {showMeetingPoint && (
        <section className="buddy-card-meeting">
          <h4>Meeting point</h4>
          <p>{group.event.meeting_point || 'Not announced yet.'}</p>
        </section>
      )}
    </article>
  );
}

export default GroupCard;
