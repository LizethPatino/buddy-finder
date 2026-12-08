/**
 * Student buddy groups screen: every group the student is in.
 */

import { useCallback } from 'react';
import { Link } from 'react-router';

import ApiStatus from '../components/ApiStatus';
import GroupCard from '../components/GroupCard';

import { getMyGroups } from '../api/matchingApi';
import { useAuth } from '../auth/AuthContext';
import { useApiResource } from '../hooks/useApiResource';

/**
 * Loads and lists the groups of the logged-in student.
 */
function MyGroupsList({ token }: { token: string }) {

  const loadGroups = useCallback(
    (signal: AbortSignal) => getMyGroups(token, signal),
    [token]
  );

  const { state, retry } = useApiResource(loadGroups);

  if (state.status === 'loading') {
    return <ApiStatus status="loading" message="Loading your groups..." />;
  }

  if (state.status === 'error') {
    return <ApiStatus status="error" message={state.error.message} onRetry={retry} />;
  }

  if (state.data.length === 0) {
    return (
      <ApiStatus
        status="empty"
        message="You haven't joined a buddy group yet. Pick an event to get started."
      />
    );
  }

  return (
    <>
      {state.data.map((group) => (
        <GroupCard key={group.id} group={group} showEventLink />
      ))}
    </>
  );
}

/**
 * Displays the student's buddy groups.
 */
function MyGroupsPage() {

  const { state } = useAuth();

  return (
    <main className="main-container">

      <section className="welcome-section">
        <h2>My groups</h2>
        <p>Meet your new buddies before the event starts.</p>
      </section>

      {state.status === 'authenticated' && (
        <MyGroupsList token={state.session.token} />
      )}

      <Link to="/events" className="back-link">
        ← Find an event
      </Link>

    </main>
  );
}

export default MyGroupsPage;
