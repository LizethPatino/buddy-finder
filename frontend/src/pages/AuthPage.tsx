
/**
 * Authentication interface for the Buddy Finder application.
 * Supports sign-in and account registration.
 */

import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';

import './AuthPage.css';

interface AuthPageProps {
  mode: 'login' | 'register';
}

/**
 * Displays Buddy Finder branding and introductory content.
 */
function AuthHero() {
  return (
    <section className="auth-hero">

      <div className="auth-brand">
        <div className="auth-logo" aria-hidden="true">
          <span></span>
          <span></span>
          <span></span>
        </div>

        <span>Buddy Finder</span>
      </div>

      <div className="auth-hero-content">

        <div className="auth-avatars" aria-hidden="true">
          <span className="auth-avatar avatar-teal">S</span>
          <span className="auth-avatar avatar-purple">T</span>
          <span className="auth-avatar avatar-pink">A</span>
          <span className="auth-avatar avatar-white">?</span>
        </div>

        <h1>
          Going to an event alone?
          Find your people first.
        </h1>

        <p>
          Join a small group of students going to the
          same event, with the same interests.
        </p>

      </div>
    </section>
  );
}

/**
 * Renders the authentication form according to the selected mode.
 * Submission currently demonstrates navigation only.
 */
function AuthPage({ mode }: AuthPageProps) {

  const isRegister = mode === 'register';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  /**
   * Validates the form and demonstrates navigation.
   * Real authentication will be handled by the backend API.
   */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (isRegister && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (isRegister && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // Temporary UI demonstration only.
    // No account is created and no credentials are persisted.

    if (isRegister) {
      navigate('/login', { replace: true });
    } else {
      navigate('/events', { replace: true });
    }
  }

  return (
    <main className="auth-page">

      <AuthHero />

      <section
        className="auth-form-panel"
        aria-labelledby="auth-heading"
      >

        <div className="auth-form-container">

          <h2 id="auth-heading">
            {isRegister ? 'Create your account' : 'Sign in'}
          </h2>

          <p className="auth-subtitle">
            {isRegister
              ? 'Meet your new buddies at QMUL.'
              : 'Welcome back to Buddy Finder.'}
          </p>

          <p className="auth-demo-notice">
            UI preview only. Please use dummy credentials.
            No real authentication is performed.
          </p>

          <form
            className="auth-form"
            onSubmit={handleSubmit}
          >

            {/* Full name — registration only */}
            {isRegister && (
              <div className="auth-field">
                <label htmlFor="full-name">
                  Full name
                </label>

                <input
                  id="full-name"
                  type="text"
                  placeholder="Your full name"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) =>
                    setFullName(event.target.value)
                  }
                  required
                />
              </div>
            )}

            {/* Email */}
            <div className="auth-field">
              <label htmlFor="email">
                QMUL email
              </label>

              <input
                id="email"
                type="email"
                placeholder="you@qmul.ac.uk"
                autoComplete="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                required
              />
            </div>

            {/* Password */}
            <div className="auth-field">
              <label htmlFor="password">
                Password
              </label>

              <div className="password-input-wrapper">

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete={
                    isRegister
                      ? 'new-password'
                      : 'current-password'
                  }
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>

              </div>
            </div>

            {/* Confirm password — registration only */}
            {isRegister && (
              <div className="auth-field">
                <label htmlFor="confirm-password">
                  Confirm password
                </label>

                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  required
                />
              </div>
            )}

            {/* Validation feedback */}
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}

            <button
              className="auth-submit-button"
              type="submit"
            >
              {isRegister ? 'Create account' : 'Sign in'}
            </button>

          </form>

          {/* Switch between login and registration */}
          <p className="auth-switch">
            {isRegister
              ? 'Already registered? '
              : 'New here? '}

            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister
                ? 'Sign in'
                : 'Create an account'}
            </Link>
          </p>

          <p className="auth-footer">
            Made for the QMUL student community.
          </p>

        </div>

      </section>
    </main>
  );
}

export default AuthPage;
