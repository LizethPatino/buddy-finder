"""Tests for the map location (Nominatim) and weather (Open-Meteo) of events."""
from datetime import datetime, timedelta, timezone

from app.services import geocoding, weather

FORECAST = {"temperature_c": 6, "rain_chance": 70, "summary": "Light rain"}
EVENT = {"title": "Winter Social", "venue": "Mile End Road, London", "starts_at": "2026-12-10T19:00:00Z"}


def test_creating_an_event_finds_it_on_the_map(client, auth_header, monkeypatch):
    """The venue is turned into coordinates once, when the event is created."""
    monkeypatch.setattr(geocoding, "find_coordinates", lambda address: (51.523, -0.040))
    headers, _ = auth_header("staff")

    body = client.post("/api/events", json=EVENT, headers=headers).get_json()

    assert (body["latitude"], body["longitude"]) == (51.523, -0.040)


def test_unknown_venue_still_creates_the_event(client, auth_header):
    """If the map service finds nothing, the event is created without a location."""
    headers, _ = auth_header("staff")

    response = client.post("/api/events", json=EVENT, headers=headers)

    assert response.status_code == 201
    assert response.get_json()["latitude"] is None


def test_weather_is_fetched_once_and_cached_for_an_hour(client, auth_header, monkeypatch):
    """Many visits within an hour make only one call to Open-Meteo."""
    calls = []
    monkeypatch.setattr(geocoding, "find_coordinates", lambda address: (51.523, -0.040))
    monkeypatch.setattr(weather, "fetch_forecast", lambda *args: calls.append(args) or FORECAST)
    headers, _ = auth_header("staff")
    event_id = client.post("/api/events", json=EVENT, headers=headers).get_json()["id"]

    first = client.get(f"/api/events/{event_id}").get_json()
    client.get(f"/api/events/{event_id}")
    client.get(f"/api/events/{event_id}")

    assert first["weather"] == FORECAST
    assert first["weather_updated_at"] is not None
    assert len(calls) == 1


def test_weather_service_down_does_not_break_the_event(client, auth_header, monkeypatch):
    """If Open-Meteo fails, the event still loads, just without weather."""
    monkeypatch.setattr(geocoding, "find_coordinates", lambda address: (51.523, -0.040))
    headers, _ = auth_header("staff")
    event_id = client.post("/api/events", json=EVENT, headers=headers).get_json()["id"]

    response = client.get(f"/api/events/{event_id}")

    assert response.status_code == 200
    assert response.get_json()["weather"] is None


def test_changing_the_venue_finds_the_new_place(client, auth_header, monkeypatch):
    """A new venue means new coordinates."""
    places = iter([(51.523, -0.040), (51.507, -0.128)])
    monkeypatch.setattr(geocoding, "find_coordinates", lambda address: next(places))
    headers, _ = auth_header("staff")
    event_id = client.post("/api/events", json=EVENT, headers=headers).get_json()["id"]

    body = client.put(f"/api/events/{event_id}", json={**EVENT, "venue": "Trafalgar Square"}, headers=headers).get_json()

    assert (body["latitude"], body["longitude"]) == (51.507, -0.128)


def test_forecast_picks_the_event_hour(monkeypatch):
    """fetch_forecast reads the hour of the event from Open-Meteo's hourly lists."""
    class FakeResponse:
        def raise_for_status(self):
            pass

        def json(self):
            hours = [f"2026-12-10T{h:02d}:00" for h in range(24)]
            temperatures = [float(h) for h in range(24)]
            return {"hourly": {"time": hours, "temperature_2m": temperatures,
                               "precipitation_probability": [40] * 24, "weather_code": [3] * 24}}

    monkeypatch.undo()  # use the real fetch_forecast, with a fake Open-Meteo
    monkeypatch.setattr(weather.requests, "get", lambda *args, **kwargs: FakeResponse())

    forecast = weather.fetch_forecast(51.5, -0.04, datetime(2026, 12, 10, 19, 30, tzinfo=timezone.utc))

    assert forecast == {"temperature_c": 19, "rain_chance": 40, "summary": "Overcast"}


def test_forecast_too_far_ahead_is_none(monkeypatch):
    """Open-Meteo refuses dates more than 16 days ahead; we answer None instead of failing."""
    import requests

    def refuse(*args, **kwargs):
        raise requests.HTTPError("400 Client Error")

    monkeypatch.undo()
    monkeypatch.setattr(weather.requests, "get", refuse)

    assert weather.fetch_forecast(51.5, -0.04, datetime.now(timezone.utc) + timedelta(days=30)) is None