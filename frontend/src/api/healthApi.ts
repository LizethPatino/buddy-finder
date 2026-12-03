
/**
 * Health-check service for the Buddy Finder backend.
 */

import { apiRequest } from './apiClient';

/**
 * Retrieves the backend health response.
 *
 * The precise response schema will be confirmed
 * when the health endpoint becomes available.
 */
export function getHealth(
  signal?: AbortSignal
): Promise<unknown> {

  return apiRequest<unknown>(
    '/health',
    { signal }
  );
}
