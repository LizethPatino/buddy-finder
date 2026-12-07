/** Verified account details and local logout. */
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
export default function ProfilePage() {
  const { state, signOut } = useAuth();
  if (state.status !== 'authenticated') return null;
  const { user } = state.session;
  return <main className="main-container">
    <section className="welcome-section"><h2>My profile</h2><p>Manage your Buddy Finder account.</p></section>
    <section className="page-panel"><h3>Account information</h3>
      <p><strong>Name:</strong> {user.name}</p>
      <p><strong>Email:</strong> {user.email}</p>
      <p><strong>Role:</strong> {user.role}</p>
      <button type="button" className="secondary-button" onClick={signOut}>Sign out</button>
      <p><Link to={user.role === 'staff' ? '/staff/events' : '/events'} className="back-link">Back to events</Link></p>
    </section>
  </main>;
}
