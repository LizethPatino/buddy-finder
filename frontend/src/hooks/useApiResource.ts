
/**
 * Reusable hook for loading data from REST APIs.
 * Handles loading, success, failure, retry and cancellation.
 */

import { useEffect, useState } from 'react';
import { ApiError } from '../api/apiClient';

/**
 * Represents the possible states of an API request.
 */
export type ApiState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: ApiError };

/**
 * Loads a resource using a stable loading function.
 *
 * Callers should memoise load using useCallback
 * and remount the consumer when its resource ID changes.
 */
export function useApiResource<T>(
  load: (signal: AbortSignal) => Promise<T>
) {
  const [state, setState] = useState<ApiState<T>>({
    status: 'loading',
  });

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    /**
     * Retrieves the resource and updates the request state.
     */
    async function fetchResource() {
      try {
        const data = await load(controller.signal);

        if (!controller.signal.aborted) {
          setState({
            status: 'success',
            data,
          });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setState({
          status: 'error',
          error:
            error instanceof ApiError
              ? error
              : new ApiError(
                  0,
                  'unexpected_error',
                  'Unable to load the requested data.'
                ),
        });
      }
    }

    void fetchResource();

    return () => {
      controller.abort();
    };
  }, [load, attempt]);

  /**
   * Starts another request after a failure.
   */
  function retry() {
    setState({ status: 'loading' });
    setAttempt((previous) => previous + 1);
  }

  return { state, retry };
}
