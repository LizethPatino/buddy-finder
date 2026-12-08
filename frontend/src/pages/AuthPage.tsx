/**
 * Authentication interface for the Buddy Finder application.
 * Supports student sign-in, staff sign-in (/staff/login) and student registration.
 */

import { useEffect, useRef, useState } from 'react';
import { login, register } from '../api/authApi';
import { useAuth } from '../auth/AuthContext';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import BlurText from '../components/reactbits/BlurText';
import './AuthPage.css';

interface AuthPageProps {
  mode: 'login' | 'register' | 'staff';
}

/**
 * Displays Buddy Finder branding and introductory content.
 */
function AuthHero({ staff }: { staff: boolean }) {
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
          {staff ? (
            <BlurText key="staff" text="Run events nobody has to attend alone." delay={80} />
          ) : (
            <BlurText key="student" text="Going to an event alone? Find your people first." delay={80} />
          )}
        </h1>

        <p>
          {staff
            ? 'Create and update events, and see how many students are claiming tickets and finding buddies.'
            : 'Join a small group of students going to the same event, with the same interests.'}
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
  const isStaff = mode === 'staff';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  // Set when someone signs in on the other role's page, to link them to the right one
  const [wrongPage, setWrongPage] = useState<'staff' | 'student' | null>(null);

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
    setWrongPage(null);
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
        if (controller.signal.aborted) return;
        // UX only: the API checks the role on every staff request anyway
        const isStaffAccount = response.user.role === 'staff';
        if (isStaffAccount !== isStaff) {
          setWrongPage(isStaffAccount ? 'staff' : 'student');
          setError(isStaffAccount
            ? 'This is a staff account. Please use the staff sign-in.'
            : 'This sign-in is for Students\' Union staff. Students sign in on the student page.');
          return;
        }
        signIn(response);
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

      <AuthHero staff={isStaff} />

      <section
        className="auth-form-panel"
        aria-labelledby="auth-heading"
      >

        <div className="auth-form-container">

          <h2 id="auth-heading">
            {isRegister ? 'Create your account' : isStaff ? 'Staff sign in' : 'Sign in'}
          </h2>

          <p className="auth-subtitle">
            {isRegister
              ? 'Meet your new buddies at QMUL.'
              : isStaff
                ? 'For Students\' Union staff who manage events.'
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
                {isStaff ? 'Staff email' : 'QMUL email'}
              </label>

              <input
                id="email"
                type="email"
                placeholder={isStaff ? 'you@qmsu.org' : 'you@qmul.ac.uk'}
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
                {wrongPage && (
                  <>
                    {' '}
                    <Link to={wrongPage === 'staff' ? '/staff/login' : '/login'}>
                      {wrongPage === 'staff' ? 'Go to staff sign-in' : 'Go to student sign-in'}
                    </Link>
                  </>
                )}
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

          {/* Switch between login and registration, or between staff and student sign-in */}
          {isStaff ? (
            <p className="auth-switch">
              Not staff? <Link to="/login">Student sign-in</Link>
            </p>
          ) : (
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
          )}

          <p className="auth-footer">
            {isStaff ? (
              'Staff accounts are set up by the Buddy Finder team.'
            ) : (
              <>
                Made for the QMUL student community.
                {!isRegister && <> Students' Union staff? <Link to="/staff/login">Staff sign-in</Link></>}
              </>
            )}
          </p>

        </div>

      </section>
    </main>
  );
}

export default AuthPage;
