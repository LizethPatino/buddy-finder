"""Weather for an event from Open-Meteo, cached on the event for 1 hour. Knows nothing about HTTP routes."""
import logging
from datetime import datetime, timedelta, timezone

import requests

from app.extensions import db

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
TIMEOUT_SECONDS = 5
CACHE_FOR = timedelta(hours=1)

# Open-Meteo sends a number (the WMO weather code). These are the words we show.
SUMMARIES = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Fog",
    51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
    61: "Light rain", 63: "Rain", 65: "Heavy rain",
    71: "Light snow", 73: "Snow", 75: "Heavy snow",
    80: "Rain showers", 81: "Rain showers", 82: "Heavy rain showers",
    95: "Thunderstorm", 96: "Thunderstorm", 99: "Thunderstorm",
}

log = logging.getLogger(__name__)


def fetch_forecast(latitude, longitude, when):
    """Forecast for one place at one hour, or None if Open-Meteo has none or fails."""
    when = when.astimezone(timezone.utc)
    day = when.date().isoformat()
    try:
        response = requests.get(
            OPEN_METEO_URL,
            params={
                "latitude": latitude,
                "longitude": longitude,
                "hourly": "temperature_2m,precipitation_probability,weather_code",
                "timezone": "UTC",
                "start_date": day,
                "end_date": day,
            },
            timeout=TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        hourly = response.json()["hourly"]
        i = hourly["time"].index(when.strftime("%Y-%m-%dT%H:00"))  # the event's hour
        return {
            "temperature_c": round(hourly["temperature_2m"][i]),
            "rain_chance": hourly["precipitation_probability"][i],
            "summary": SUMMARIES.get(hourly["weather_code"][i], "Mixed weather"),
        }
    except (requests.RequestException, ValueError, KeyError, TypeError) as error:
        # Too far ahead, no internet, odd answer... never break our API
        log.warning("Weather failed for (%s, %s) at %s: %s", latitude, longitude, when, error)
        return None


def refresh_weather(event):
    """Update the event's cached weather if it is missing or older than 1 hour."""
    if event.latitude is None or event.longitude is None:
        return  # no location, no weather
    now = datetime.now(timezone.utc)
    if event.weather_updated_at and now - event.weather_updated_at < CACHE_FOR:
        return  # still fresh: no call to Open-Meteo

    forecast = fetch_forecast(event.latitude, event.longitude, event.starts_at)
    if forecast is not None:
        event.weather = forecast
    # Mark the time even if it failed, so we try again in 1 hour, not on every visit
    event.weather_updated_at = now
    db.session.commit()