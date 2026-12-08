/**
 * Authentication interface for the Buddy Finder application.
 * Supports sign-in and account registration.
 */

import { useEffect, useRef, useState } from 'react';
import { login, register } from '../api/authApi';
import { useAuth } from '../auth/AuthContext';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import BlurText from '../components/reactbits/BlurText';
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
          <BlurText text="Going to an event alone? Find your people first." delay={80} />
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
 * Submission uses the authentication API.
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
  const { signIn } = useAuth();
  const location = useLocation();
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  /**
   * Validates and submits the authentication form.
   * Credentials are sent only to the backend API.
   */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    setError('');
    const name = fullName.trim();
    if (isRegister && (!name || name.length > 100)) { setError('Enter a name of 1–100 characters.'); return; }
    if (isRegister && password !== confirmPassword) { setError('Passwords do not match.'); return; }
    if (isRegister && (password.length < 8 || new TextEncoder().encode(password).length > 72)) {
      setError('Use at least 8 characters and at most 72 UTF-8 bytes.'); return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    try {
      const credentials = { email: email.trim(), password };
      if (isRegister) {
        await register({ name, ...credentials }, controller.signal);
        if (!controller.signal.aborted) navigate('/login', { replace: true, state: { registered: true } });
      } else {
        const response = await login(credentials, controller.signal);
        if (!controller.signal.aborted) signIn(response);
      }
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Authentication failed.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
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

          {!isRegister && location.state?.registered === true && (
            <p role="status">Account created. You can now sign in.</p>
          )}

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
              disabled={pending}
              aria-busy={pending}
            >
              {pending ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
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
