/** Student buddy groups screen. */
import { useCallback } from 'react';
import { Link } from 'react-router';
import ApiStatus from '../components/ApiStatus';
import GroupCard from '../components/GroupCard';
import { ApiError } from '../api/apiClient';
import { getMyGroups } from '../api/matchingApi';
import { useAuth } from '../auth/AuthContext';
import { useApiResource } from '../hooks/useApiResource';

/** Loads, refreshes and lists the current student's groups. */
function MyGroupsList({ token }: { token: string }) {
  const { invalidate } = useAuth();
  const loadGroups = useCallback(async (signal: AbortSignal) => {
    try {
      return await getMyGroups(token, signal);
    } catch (cause) {
      if (!signal.aborted && cause instanceof ApiError && cause.status === 401) invalidate(token);
      throw cause;
    }
  }, [token, invalidate]);
  const { state, retry } = useApiResource(loadGroups);

  return (
    <>
      <div className="buddy-groups-toolbar">
        <button className="buddy-refresh" type="button" onClick={retry} disabled={state.status === 'loading'}>
          {state.status === 'loading' ? 'Refreshing…' : 'Refresh groups'}
        </button>
      </div>
      {state.status === 'loading' ? (
        <ApiStatus status="loading" message="Loading your groups..." />
      ) : state.status === 'error' ? (
        <ApiStatus status="error" message={state.error.message} onRetry={retry} />
      ) : state.data.length === 0 ? (
        <ApiStatus status="empty" message="You haven't joined a buddy group yet. Pick an event to get started." />
      ) : (
        <div className="buddy-groups-list">
          {state.data.map((group) => <GroupCard key={group.id} group={group} showEventLink />)}
        </div>
      )}
    </>
  );
}

/** Displays groups only for the authenticated session. */
function MyGroupsPage() {
  const { state } = useAuth();
  return (
    <main className="main-container">
      <section className="welcome-section">
        <h2>My groups</h2>
        <p>Meet your new buddies before the event starts.</p>
      </section>
      {state.status === 'authenticated' && <MyGroupsList key={state.session.token} token={state.session.token} />}
      <Link to="/events" className="back-link">← Find an event</Link>
    </main>
  );
}

export default MyGroupsPage;
