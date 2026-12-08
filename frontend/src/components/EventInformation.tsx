
/**
 * "Before you go": the side column of the event page. Where to meet, the map
 * and the weather. Shows the two external services where everyone can see them:
 * the map location (Nominatim + OpenStreetMap) and the forecast (Open-Meteo).
 * Missing external-service data is handled gracefully.
 */

import type { ReactNode } from 'react';

import type { EventResponse } from '../types/eventApi';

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

  const rainChance =
    typeof data.rain_chance === 'number' &&
    Number.isFinite(data.rain_chance)
      ? Math.min(Math.max(data.rain_chance, 0), 100)
      : null;

  if (temperature === null && !summary) {
    return null;
  }

  return { temperature, summary, rainChance };
}

/**
 * Formats when the forecast was last fetched, in London time.
 */
function formatCheckedAt(value: string | null) {
  if (!value) return null;

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/London',
  }).format(date);
}

/**
 * Formats the event start for the forecast, e.g. "Wed 9 Dec, 18:30".
 */
function formatForecastFor(value: string) {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/London',
  }).format(date);
}

/**
 * A credit line for an external service. Links open in a new tab.
 */
function Source({ children }: { children: ReactNode }) {
  return <p className="side-source">{children}</p>;
}

/**
 * Displays the meeting point, the map and the weather, one card each.
 */
export default function EventInformation({
  event,
}: {
  event: EventResponse;
}) {
  const weather = readWeather(event.weather);
  const checkedAt = formatCheckedAt(event.weather_updated_at);
  const forecastFor = formatForecastFor(event.starts_at);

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

  // A small box around the venue, with a pin on it.
  // Smaller numbers zoom in. The box is wider than tall, like the map.
  const ZOOM_LAT = 0.001;
  const ZOOM_LON = 0.003;

  const embedUrl = validCoordinates
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${longitude - ZOOM_LON},${latitude - ZOOM_LAT},${longitude + ZOOM_LON},${latitude + ZOOM_LAT}&layer=mapnik&marker=${latitude},${longitude}`
    : null;

  return (
    <aside className="event-side" aria-labelledby="before-you-go">

      <h2 id="before-you-go" className="section-title">Before you go</h2>

      {/* Where the group meets */}
      <article className="side-card side-meet">
        <h3 className="side-label">Meet your group at</h3>
        <p className="side-meet-place">{event.meeting_point || 'Not announced yet'}</p>
      </article>

      {/* Map: Nominatim found the coordinates, OpenStreetMap draws the map */}
      <article className="side-card">
        <h3 className="side-label">Where it is</h3>
        <p className="side-strong">{event.venue}</p>

        {embedUrl && mapUrl ? (
          <>
            <iframe
              className="side-map"
              title={`Map of ${event.venue}`}
              src={embedUrl}
              loading="lazy"
            />
            <Source>
              Location by{' '}
              <a href="https://nominatim.org/" target="_blank" rel="noopener noreferrer">Nominatim</a>
              {' · Map © '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>
              {' · '}
              <a href={mapUrl} target="_blank" rel="noopener noreferrer">Open larger map ↗</a>
            </Source>
          </>
        ) : (
          <p className="side-muted">We couldn't place this venue on the map.</p>
        )}
      </article>

      {/* Weather from Open-Meteo, for the hour the event starts */}
      <article className="side-card">
        <h3 className="side-label">Weather at the event</h3>

        {weather ? (
          <>
            {forecastFor && <p className="side-strong">{forecastFor}</p>}

            <div className="side-weather">
              {weather.temperature !== null && (
                <p className="side-temperature">{weather.temperature}°C</p>
              )}
              {weather.summary && <p className="side-summary">{weather.summary}</p>}
            </div>

            {weather.rainChance !== null && (
              <div className="side-rain">
                <div className="side-rain-text">
                  <span>Chance of rain</span>
                  <strong>{weather.rainChance}%</strong>
                </div>
                <div
                  className="side-rain-bar"
                  role="meter"
                  aria-label="Chance of rain"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={weather.rainChance}
                >
                  <span style={{ width: `${weather.rainChance}%` }} />
                </div>
              </div>
            )}

            <Source>
              Forecast by{' '}
              <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
              {checkedAt && ` · checked ${checkedAt}`}
            </Source>
          </>
        ) : (
          <p className="side-muted">
            The forecast shows up here when the event is less than 16 days away.
          </p>
        )}
      </article>

    </aside>
  );
}
