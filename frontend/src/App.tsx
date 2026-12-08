/** Role-aware application routing. Backend authorization remains mandatory. */
import { Routes, Route, Navigate, Outlet } from 'react-router';
import Navbar from './components/Navbar';
import ApiStatus from './components/ApiStatus';
import AuthProvider from './auth/AuthProvider';
import { useAuth } from './auth/AuthContext';
import type { UserRole } from './types/auth';
import AuthPage from './pages/AuthPage';
import EventsPage from './pages/EventsPage';
import EventDetailsPage from './pages/EventDetailsPage';
import MyGroupsPage from './pages/MyGroupsPage';
import ProfilePage from './pages/ProfilePage';
import StaffEventsPage from './pages/StaffEventsPage';
import './App.css';

/** The correct landing page for an authenticated account. */
function home(role: UserRole) { return role === 'staff' ? '/staff/events' : '/events'; }
/** Prevent protected content from rendering until the session is verified. */
function SessionGate() {
  const { state, retry, signOut } = useAuth();
  if (state.status === 'checking') return <main className="main-container"><ApiStatus status="loading" message="Checking your session…" /></main>;
  if (state.status === 'error') return <main className="main-container"><ApiStatus status="error" message={state.message} onRetry={retry} /><button className="secondary-button" onClick={signOut}>Sign in again</button></main>;
  return <Outlet />;
}
/** Redirect authenticated users away from the public login forms. */
function PublicAuth({ mode }: { mode: 'login' | 'register' | 'staff' }) {
  const { state } = useAuth();
  return state.status === 'authenticated' ? <Navigate to={home(state.session.user.role)} replace /> : <AuthPage key={mode} mode={mode} />;
}
/** Enforce role-specific navigation; the API independently verifies JWT roles. */
function ProtectedLayout({ role }: { role?: UserRole }) {
  const { state } = useAuth();
  if (state.status !== 'authenticated') return <Navigate to={role === 'staff' ? '/staff/login' : '/login'} replace />;
  if (role && state.session.user.role !== role) return <Navigate to={home(state.session.user.role)} replace />;
  return <><Navbar /><Outlet /></>;
}
/** Default route respects the current account. */
function Home() {
  const { state } = useAuth();
  return <Navigate to={state.status === 'authenticated' ? home(state.session.user.role) : '/login'} replace />;
}
export default function App() {
  return <AuthProvider><Routes><Route element={<SessionGate />}>
    <Route index element={<Home />} />
    <Route path="login" element={<PublicAuth mode="login" />} />
    <Route path="register" element={<PublicAuth mode="register" />} />
    <Route path="staff/login" element={<PublicAuth mode="staff" />} />
    <Route element={<ProtectedLayout role="student" />}>
      <Route path="events" element={<EventsPage />} />
      <Route path="events/:eventId" element={<EventDetailsPage />} />
      <Route path="groups" element={<MyGroupsPage />} />
    </Route>
    <Route element={<ProtectedLayout role="staff" />}>
      <Route path="staff" element={<Navigate to="/staff/events" replace />} />
      <Route path="staff/events" element={<StaffEventsPage />} />
      <Route path="staff/profile" element={<ProfilePage />} />
    </Route>
    <Route element={<ProtectedLayout role="student" />}><Route path="profile" element={<ProfilePage />} /></Route>
    <Route path="*" element={<Home />} />
  </Route></Routes></AuthProvider>;
}
