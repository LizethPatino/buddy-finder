"""Turn an address into coordinates with Nominatim (OpenStreetMap). Knows nothing about HTTP routes."""
import logging

import requests

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
# Nominatim asks every app to identify itself
USER_AGENT = "BuddyFinder/1.0 (QMUL student project; https://github.com/LizethPatino/buddy-finder)"
TIMEOUT_SECONDS = 5

log = logging.getLogger(__name__)


def find_coordinates(address):
    """Return (latitude, longitude) for a UK address, or None if not found or the service fails."""
    try:
        response = requests.get(
            NOMINATIM_URL,
            params={"q": address, "format": "json", "limit": 1, "countrycodes": "gb"},
            headers={"User-Agent": USER_AGENT},
            timeout=TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        results = response.json()
        if not results:
            return None
        return float(results[0]["lat"]), float(results[0]["lon"])
    except (requests.RequestException, ValueError, KeyError) as error:
        # A failing external service must never break our API
        log.warning("Geocoding failed for %r: %s", address, error)
        return None