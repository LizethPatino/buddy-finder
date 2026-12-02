
/**
 * Shared HTTP client for the Buddy Finder REST API.
 *
 * Handles JSON requests, authentication headers,
 * HTTP errors and network failures.
 */

const API_BASE_URL = '/api';

/**
 * Supported HTTP methods.
 */
type HttpMethod =
  | 'GET'
  | 'POST'
  | 'PUT'
  | 'PATCH'
  | 'DELETE';

/**
 * Configuration for an individual API request.
 */
interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  token?: string;
  signal?: AbortSignal;
}

/**
 * Represents an API or network failure.
 */
export class ApiError extends Error {

  readonly status: number;
  readonly code: string;

  constructor(
    status: number,
    code: string,
    message: string
  ) {
    super(message);

    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Checks whether a response is a JSON object.
 */
function isRecord(
  value: unknown
): value is Record<string, unknown> {

  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

/**
 * Sends an HTTP request to the Buddy Finder API.
 *
 * The generic type T represents the expected
 * successful response body.
 *
 * Pass void as T for endpoints returning HTTP 204.
 */
export async function apiRequest<T>(
  path: `/${string}`,
  options: RequestOptions = {}
): Promise<T> {

  const {
    method = 'GET',
    body,
    token,
    signal,
  } = options;

  const headers = new Headers({
    Accept: 'application/json',
  });

  if (body !== undefined) {
    headers.set(
      'Content-Type',
      'application/json'
    );
  }

  if (token) {
    headers.set(
      'Authorization',
      `Bearer ${token}`
    );
  }

  const requestBody =
    body === undefined
      ? undefined
      : JSON.stringify(body);

  let response: Response;
  let responseText: string;

  try {

    response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        method,
        headers,
        body: requestBody,
        signal,
      }
    );

    responseText = await response.text();

  } catch (error) {

    // Preserve request cancellation.
    if (
      signal?.aborted ||
      (error instanceof Error &&
        error.name === 'AbortError')
    ) {
      throw error;
    }

    throw new ApiError(
      0,
      'network_error',
      'Unable to connect to the server. Please try again.'
    );
  }

  // DELETE endpoints may return no response body.
  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown;
  let validJson = false;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
      validJson = true;
    } catch {
      // A proxy or server may return an HTML error page.
      validJson = false;
    }
  }

  // Fetch does not automatically reject HTTP errors.
  if (!response.ok) {

    const errorBody = isRecord(data)
      ? data
      : {};

    throw new ApiError(
      response.status,

      typeof errorBody.error === 'string'
        ? errorBody.error
        : 'http_error',

      typeof errorBody.message === 'string'
        ? errorBody.message
        : `Request failed (${response.status}).`
    );
  }

  if (!validJson) {
    throw new ApiError(
      response.status,
      'invalid_response',
      'The server returned an unexpected response.'
    );
  }

  return data as T;
}
