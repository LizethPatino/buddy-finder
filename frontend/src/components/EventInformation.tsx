
/**
 * Displays additional event information returned by the API.
 * Missing external-service data is handled gracefully.
 */

import type { EventResponse } from '../types/eventApi';

/**
 * Accepts only valid HTTP or HTTPS external links.
 */
function safeExternalUrl(value: string | null): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);

    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/**
 * Extracts supported weather fields from the API's raw JSON.
 */
function readWeather(value: unknown) {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value)
  ) {
    return null;
  }

  const data = value as Record<string, unknown>;

  const temperature =
    typeof data.temperature_c === 'number' &&
    Number.isFinite(data.temperature_c)
      ? data.temperature_c
      : null;

  const summary =
    typeof data.summary === 'string'
      ? data.summary
      : null;

  if (temperature === null && !summary) {
    return null;
  }

  return { temperature, summary };
}

/**
 * Formats the weather cache timestamp in London time.
 */
function formatUpdatedAt(value: string | null) {
  if (!value) return null;

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/London',
  }).format(date);
}

/**
 * Displays meeting point, weather, map and ticket links.
 */
export default function EventInformation({
  event,
}: {
  event: EventResponse;
}) {
  const weather = readWeather(event.weather);
  const updatedAt = formatUpdatedAt(event.weather_updated_at);
  const ticketUrl = safeExternalUrl(event.native_url);

  const latitude = event.latitude;
  const longitude = event.longitude;

  const validCoordinates =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;

  const mapUrl = validCoordinates
    ? `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`
    : null;

  return (
    <section
      className="page-panel event-information-panel"
      aria-labelledby="event-information-heading"
    >
      <h3 id="event-information-heading">
        Event information
      </h3>

      <div className="event-information-grid">

        <div className="event-information-item">
          <h4>Meeting point</h4>
          <p>
            {event.meeting_point || 'Not announced yet.'}
          </p>
        </div>

        <div className="event-information-item">
          <h4>Cached event weather</h4>

          {weather ? (
            <>
              {weather.temperature !== null && (
                <p className="event-temperature">
                  {weather.temperature}°C
                </p>
              )}

              {weather.summary && <p>{weather.summary}</p>}

              {updatedAt && (
                <p className="event-weather-updated">
                  Updated: {updatedAt}
                </p>
              )}
            </>
          ) : (
            <p>Weather information is not available yet.</p>
          )}
        </div>

        <div className="event-information-item">
          <h4>Buddy matching</h4>
          <p>
            {Number.isInteger(event.looking_count) &&
            event.looking_count >= 0
              ? `${event.looking_count} ${
                  event.looking_count === 1
                    ? 'student'
                    : 'students'
                } currently looking for a group.`
              : 'Matching count is unavailable.'}
          </p>
        </div>

        <div className="event-information-item">
          <h4>Event venue</h4>
          <p>{event.venue}</p>
        </div>

      </div>

      <div className="event-external-actions">

        {mapUrl ? (
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="secondary-button"
          >
            View location on map ↗
          </a>
        ) : (
          <p>Map location is not available yet.</p>
        )}

        {ticketUrl ? (
          <a
            href={ticketUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="primary-button"
          >
            Event tickets ↗
          </a>
        ) : (
          <p>Ticket link is not available yet.</p>
        )}

      </div>
    </section>
  );
}
