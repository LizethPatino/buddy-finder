
/**
 * Root component of Buddy Finder.
 * Defines application routes and shared page layouts.
 */

import {
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router';

import Navbar from './components/Navbar';

import AuthPage from './pages/AuthPage';
import EventsPage from './pages/EventsPage';
import EventDetailsPage from './pages/EventDetailsPage';
import MyGroupsPage from './pages/MyGroupsPage';
import ProfilePage from './pages/ProfilePage';

import './App.css';

/**
 * Shared layout for student-facing pages.
 */
function StudentLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
}

/**
 * Defines public authentication routes and student routes.
 */
function App() {
  return (
    <Routes>

      {/* Default entry point */}
      <Route
        path="/"
        element={<Navigate to="/login" replace />}
      />

      {/* Public authentication screens */}
      <Route
        path="/login"
        element={<AuthPage key="login" mode="login" />}
      />

      <Route
        path="/register"
        element={<AuthPage key="register" mode="register" />}
      />

      {/* Student application screens */}
      <Route element={<StudentLayout />}>

        <Route
          path="events"
          element={<EventsPage />}
        />

        <Route
          path="events/:eventId"
          element={<EventDetailsPage />}
        />

        <Route
          path="groups"
          element={<MyGroupsPage />}
        />

        <Route
          path="profile"
          element={<ProfilePage />}
        />

      </Route>

      {/* Fallback for unknown routes */}
      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />

    </Routes>
  );
}

export default App;
