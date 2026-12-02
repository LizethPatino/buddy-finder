
/**
 * Student buddy groups screen.
 * Actual group retrieval requires authentication.
 */

import ApiStatus from '../components/ApiStatus';

/**
 * Displays the current availability of buddy groups.
 */
function MyGroupsPage() {
  return (
    <main className="main-container">

      <section className="welcome-section">
        <h2>My groups</h2>
        <p>Meet your new buddies before the event starts.</p>
      </section>

      <ApiStatus
        status="empty"
        message="Group information will be available after authentication and matching integration."
      />

    </main>
  );
}

export default MyGroupsPage;
