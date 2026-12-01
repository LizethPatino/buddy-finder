
/**
 * Data models for interest selection and buddy matching.
 */

/**
 * Represents an interest displayed in the matching interface.
 */
export interface Interest {
  id: string;
  label: string;
}

/**
 * Request payload for the event opt-in API.
 */
export interface OptInRequest {
  interests: string[];
}
