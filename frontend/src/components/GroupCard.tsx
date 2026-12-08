/**
 * Shows one buddy group: whether it is ready, the meeting point and the members.
 * Members show first name and interests only.
 */

import { Link } from 'react-router';

import { mockInterests } from '../data/mockInterests';

import type { Group } from '../types/matching';

const READY_SIZE = 3;

/**
 * Turns interest ids into their labels, e.g. ['first_year'] -> 'First year'.
 */
function interestLabels(ids: string[]): string {
  return ids
    .map((id) => mockInterests.find((interest) => interest.id === id)?.label ?? id)
    .join(', ');
}

interface GroupCardProps {
  group: Group;
  showEventLink?: boolean;
}

/**
 * Renders a group as a status card.
 */
function GroupCard({ group, showEventLink = false }: GroupCardProps) {
  return (
    <article className="matching-feedback" aria-label={`Group for ${group.event.title}`}>

      <h3>
        {group.ready
          ? 'Your group is ready'
          : `Waiting for more buddies (${group.members.length}/${READY_SIZE})`}
      </h3>

      {showEventLink && (
        <p>
          <Link to={`/events/${group.event.id}`}>{group.event.title}</Link>
        </p>
      )}

      <p>
        <strong>Meeting point:</strong> {group.event.meeting_point || 'Not announced yet.'}
      </p>

      <ul>
        {group.members.map((member, index) => (
          <li key={`${member.name}-${index}`}>
            <strong>
              {member.name}
              {member.is_me && ' (you)'}
            </strong>
            : {interestLabels(member.interests)}
          </li>
        ))}
      </ul>

    </article>
  );
}

export default GroupCard;