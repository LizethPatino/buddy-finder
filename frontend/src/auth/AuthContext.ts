/** Authentication state shared by the application. */
import { createContext, useContext } from 'react';
import type { LoginResponse, User } from '../types/auth';
export interface Session { token: string; user: User; expiresAt: number }
export type AuthState = { status: 'anonymous' } | { status: 'checking'; token: string } |
  { status: 'error'; token: string; message: string } | { status: 'authenticated'; session: Session };
interface AuthContextValue {
  state: AuthState;
  signIn: (response: LoginResponse) => void;
  signOut: () => void;
  invalidate: (token: string) => void;
  retry: () => void;
}
export const AuthContext = createContext<AuthContextValue | null>(null);
/** Access the shared authentication provider. */
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is missing');
  return value;
}
