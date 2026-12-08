/** Restores, validates and expires the current tab's authentication session. */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ApiError } from '../api/apiClient';
import { getCurrentUser } from '../api/authApi';
import type { LoginResponse } from '../types/auth';
import { AuthContext } from './AuthContext';
import type { AuthState } from './AuthContext';
import { tokenExpiry } from './session';

const KEY = 'buddy-finder.access-token';
/** Store only the token in this tab, not credentials or unverified roles. */
function store(token: string | null) {
  try {
    if (token === null) sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, token);
  } catch { /* Storage may be unavailable; in-memory login still works. */ }
}
/** A refresh must verify the saved token with /me before rendering private pages. */
function initialState(): AuthState {
  try {
    const token = sessionStorage.getItem(KEY);
    if (token && (tokenExpiry(token) ?? 0) > Date.now()) return { status: 'checking', token };
  } catch { /* No recoverable session. */ }
  return { status: 'anonymous' };
}
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState);
  const currentToken = useRef<string | null>(state.status === 'checking' ? state.token : null);
  const checking = state.status === 'checking' ? state.token : null;
  useEffect(() => { if (state.status === 'anonymous') store(null); }, [state.status]);
  const active = state.status === 'authenticated' ? state.session : null;
  const signOut = useCallback(() => { currentToken.current = null; store(null); setState({ status: 'anonymous' }); }, []);
  /** Ignore a late 401 from an older session. */
  const invalidate = useCallback((token: string) => {
    if (currentToken.current === token) signOut();
  }, [signOut]);
  useEffect(() => {
    if (!checking) return;
    const controller = new AbortController();
    getCurrentUser(checking, controller.signal).then(user => {
      if (controller.signal.aborted || currentToken.current !== checking) return;
      const expiresAt = tokenExpiry(checking) ?? 0;
      if (expiresAt <= Date.now()) { signOut(); return; }
      setState({ status: 'authenticated', session: { token: checking, user, expiresAt } });
    }).catch((error: unknown) => {
      if (controller.signal.aborted || currentToken.current !== checking) return;
      if (error instanceof ApiError && error.status === 401) { signOut(); return; }
      setState({ status: 'error', token: checking, message: 'Unable to verify your session. Please retry or sign in again.' });
    });
    return () => controller.abort();
  }, [checking, signOut]);
  useEffect(() => {
    if (!active) return;
    const expire = () => { if (currentToken.current === active.token && Date.now() >= active.expiresAt) signOut(); };
    const timer = window.setTimeout(() => { if (currentToken.current === active.token) expire(); }, Math.min(Math.max(0, active.expiresAt - Date.now()), 2147483647));
    window.addEventListener('focus', expire);
    return () => { window.clearTimeout(timer); window.removeEventListener('focus', expire); };
  }, [active, signOut]);
  /** The login response has already passed the account schema check. */
  function signIn(response: LoginResponse) {
    const expiresAt = tokenExpiry(response.access_token) ?? 0;
    if (expiresAt <= Date.now()) throw new Error('The server returned an invalid or expired session.');
    currentToken.current = response.access_token;
    store(response.access_token);
    setState({ status: 'authenticated', session: { token: response.access_token, user: response.user, expiresAt } });
  }
  /** Retry session validation after a temporary network failure. */
  function retry() {
    if (state.status === 'error') setState({ status: 'checking', token: state.token });
  }
  return <AuthContext.Provider value={{ state, signIn, signOut, invalidate, retry }}>{children}</AuthContext.Provider>;
}
