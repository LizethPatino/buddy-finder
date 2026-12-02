
/**
 * REST API service for Buddy Finder authentication.
 *
 * Endpoint paths follow the documented API contract.
 * Request and response schemas will be finalised
 * when the backend authentication endpoints are available.
 */

import { apiRequest } from './apiClient.ts';

/**
 * Temporary request body type until the backend
 * authentication schemas are confirmed.
 */
type AuthRequestBody = Record<string, unknown>;

/**
 * Registers a new user.
 *
 * Expected HTTP status: 201 Created.
 */
export function register(
  payload: AuthRequestBody,
  signal?: AbortSignal
): Promise<unknown> {

  return apiRequest<unknown>(
    '/auth/register',
    {
      method: 'POST',
      body: payload,
      signal,
    }
  );
}

/**
 * Authenticates a user.
 *
 * The backend is expected to return a JWT
 * and the authenticated user's information.
 */
export function login(
  payload: AuthRequestBody,
  signal?: AbortSignal
): Promise<unknown> {

  return apiRequest<unknown>(
    '/auth/login',
    {
      method: 'POST',
      body: payload,
      signal,
    }
  );
}

/**
 * Retrieves the currently authenticated user.
 *
 * Requires a valid Bearer JWT.
 */
export function getCurrentUser(
  token: string,
  signal?: AbortSignal
): Promise<unknown> {

  return apiRequest<unknown>(
    '/me',
    {
      token,
      signal,
    }
  );
}

