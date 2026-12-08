/** Typed authentication service with runtime response checks. */
import { ApiError, apiRequest } from './apiClient.ts';
import type { LoginRequest, LoginResponse, RegisterRequest, User } from '../types/auth';

/** Reject malformed account responses rather than assuming a valid role. */
function parseUser(value: unknown): User {
  if (typeof value === 'object' && value !== null && 'id' in value &&
      typeof value.id === 'number' && Number.isSafeInteger(value.id) && value.id > 0 &&
      'name' in value && typeof value.name === 'string' &&
      'email' in value && typeof value.email === 'string' &&
      'role' in value && (value.role === 'student' || value.role === 'staff')) {
    return { id: value.id, name: value.name, email: value.email, role: value.role };
  }
  throw new ApiError(200, 'invalid_response', 'The server returned invalid account information.');
}

/** Public registration always creates a student on the server. */
export async function register(payload: RegisterRequest, signal?: AbortSignal): Promise<User> {
  return parseUser(await apiRequest<unknown>('/auth/register', {
    method: 'POST', body: { name: payload.name, email: payload.email, password: payload.password }, signal,
  }));
}

/** Exchange credentials for a signed access token and account. */
export async function login(payload: LoginRequest, signal?: AbortSignal): Promise<LoginResponse> {
  const value = await apiRequest<unknown>('/auth/login', {
    method: 'POST', body: { email: payload.email, password: payload.password }, signal,
  });
  if (typeof value !== 'object' || value === null || !('access_token' in value) ||
      typeof value.access_token !== 'string' || !value.access_token.trim() || !('user' in value)) {
    throw new ApiError(200, 'invalid_response', 'The server returned an invalid login response.');
  }
  return { access_token: value.access_token, user: parseUser(value.user) };
}

/** Validate the current session with the backend. */
export async function getCurrentUser(token: string, signal?: AbortSignal): Promise<User> {
  return parseUser(await apiRequest<unknown>('/me', { token, signal }));
}
