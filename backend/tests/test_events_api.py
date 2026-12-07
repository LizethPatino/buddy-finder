"""Tests for the events endpoints, against the contract in docs/api.md."""
import pytest

EVENT = {
    "title": "Winter Social",
    "venue": "Students' Union, Mile End",
    "starts_at": "2026-12-04T19:00:00+00:00",
    "meeting_point": "Hub entrance, 20 min before",
    "native_url": "https://www.qmsu.org/ents/event/123",
}


@pytest.fixture
def staff(auth_header):
    """Authorization header for a staff member."""
    return auth_header("staff")[0]


@pytest.fixture
def make_event(client, staff):
    """Create an event through the API and return its JSON."""
    def _make(**changes):
        response = client.post("/api/events", json={**EVENT, **changes}, headers=staff)
        assert response.status_code == 201, response.get_json()
        return response.get_json()
    return _make


def assert_error(response, status, code=None):
    """Every error uses the same shape: {"error": ..., "message": ...}."""
    assert response.status_code == status
    body = response.get_json()
    assert set(body) == {"error", "message"}, body
    if code:
        assert body["error"] == code


# --- Create ---------------------------------------------------------------------------------

def test_staff_creates_an_event(client, auth_header, connect):
    headers, staff_id = auth_header("staff")
    response = client.post("/api/events", json=EVENT, headers=headers)
    assert response.status_code == 201
    body = response.get_json()
    assert body["title"] == "Winter Social"
    assert body["starts_at"] == "2026-12-04T19:00:00+00:00"
    assert body["looking_count"] == 0
    assert body["weather"] is None
    assert response.headers["Location"].endswith(f"/api/events/{body['id']}")
    created_by = connect().execute("SELECT created_by FROM events WHERE id = %s", (body["id"],)).fetchone()[0]
    assert created_by == staff_id


def test_create_needs_a_token(client):
    assert_error(client.post("/api/events", json=EVENT), 401, "unauthorized")


def test_create_rejects_a_bad_token(client):
    assert_error(client.post("/api/events", json=EVENT, headers={"Authorization": "Bearer nope"}), 401)


def test_students_cannot_create_events(client, auth_header):
    assert_error(client.post("/api/events", json=EVENT, headers=auth_header("student")[0]), 403, "forbidden")


@pytest.mark.parametrize("bad", [
    {"title": ""},
    {"title": None},
    {"starts_at": "next friday"},
    {"starts_at": "2026-12-04T19:00:00"},  # no timezone: ambiguous
    {"native_url": "not a url"},
    {"unknown_field": 1},
])
def test_create_rejects_invalid_events(client, staff, bad):
    assert_error(client.post("/api/events", json={**EVENT, **bad}, headers=staff), 400, "invalid_request")


def test_create_rejects_missing_fields(client, staff):
    assert_error(client.post("/api/events", json={"title": "x"}, headers=staff), 400, "invalid_request")


# --- Read -----------------------------------------------------------------------------------

def test_get_one_event(client, make_event):
    event = make_event()
    response = client.get(f"/api/events/{event['id']}")
    assert response.status_code == 200
    body = response.get_json()
    assert body == event
    for field in ("latitude", "longitude", "weather", "weather_updated_at", "native_url", "looking_count"):
        assert field in body


def test_get_unknown_event_is_404(client):
    assert_error(client.get("/api/events/999999"), 404, "not_found")


def test_list_is_public_sorted_and_paged(client, make_event):
    make_event(title="Later", starts_at="2026-12-09T19:00:00+00:00")
    make_event(title="Sooner", starts_at="2026-12-05T19:00:00+00:00")
    make_event(title="Middle", starts_at="2026-12-07T19:00:00+00:00")

    body = client.get("/api/events?per_page=2").get_json()
    assert [e["title"] for e in body["items"]] == ["Sooner", "Middle"]
    assert (body["page"], body["per_page"], body["total"]) == (1, 2, 3)

    body = client.get("/api/events?per_page=2&page=2").get_json()
    assert [e["title"] for e in body["items"]] == ["Later"]


def test_list_filters_by_date(client, make_event):
    make_event(title="Early", starts_at="2026-12-01T19:00:00+00:00")
    make_event(title="Inside", starts_at="2026-12-05T19:00:00+00:00")
    make_event(title="Late", starts_at="2026-12-20T19:00:00+00:00")
    body = client.get("/api/events?from=2026-12-02T00:00:00Z&to=2026-12-10T00:00:00Z").get_json()
    assert [e["title"] for e in body["items"]] == ["Inside"]
    assert body["total"] == 1


@pytest.mark.parametrize("query", [
    "from=yesterday",
    "page=0",
    "per_page=0",
    "per_page=101",
    "from=2026-12-10T00:00:00Z&to=2026-12-01T00:00:00Z",
])
def test_list_rejects_bad_filters(client, query):
    assert_error(client.get(f"/api/events?{query}"), 400, "invalid_request")


def test_looking_count_counts_students_without_a_group(client, make_event, connect):
    event = make_event()
    conn = connect()
    # Three students with tickets: two still looking, one already in a group.
    student_ids = [
        conn.execute(
            "INSERT INTO users (name, email, password_hash) VALUES ('S', %s, 'x') RETURNING id",
            (f"look{i}-{event['id']}@qmul.ac.uk",),
        ).fetchone()[0]
        for i in range(3)
    ]
    group_id = conn.execute(
        "INSERT INTO buddy_groups (event_id) VALUES (%s) RETURNING id", (event["id"],)
    ).fetchone()[0]
    for i, user_id in enumerate(student_ids):
        conn.execute("INSERT INTO tickets (user_id, event_id) VALUES (%s, %s)", (user_id, event["id"]))
        conn.execute(
            "INSERT INTO optins (user_id, event_id, interests, group_id) VALUES (%s, %s, %s, %s)",
            (user_id, event["id"], ["music"], group_id if i == 0 else None),
        )

    assert client.get(f"/api/events/{event['id']}").get_json()["looking_count"] == 2
    assert client.get("/api/events").get_json()["items"][0]["looking_count"] == 2


# --- Update ---------------------------------------------------------------------------------

def test_staff_updates_an_event(client, staff, make_event):
    event = make_event()
    response = client.put(f"/api/events/{event['id']}", json={**EVENT, "title": "Winter Ball"}, headers=staff)
    assert response.status_code == 200
    assert response.get_json()["title"] == "Winter Ball"
    assert client.get(f"/api/events/{event['id']}").get_json()["title"] == "Winter Ball"


def test_update_errors(client, staff, auth_header, make_event):
    event = make_event()
    url = f"/api/events/{event['id']}"
    assert_error(client.put(url, json=EVENT), 401)
    assert_error(client.put(url, json=EVENT, headers=auth_header("student")[0]), 403)
    assert_error(client.put(url, json={"title": "only a title"}, headers=staff), 400)
    assert_error(client.put("/api/events/999999", json=EVENT, headers=staff), 404, "not_found")


# --- Delete ---------------------------------------------------------------------------------

def test_staff_deletes_an_event_and_its_tickets(client, staff, make_event, connect):
    event = make_event()
    conn = connect()
    user_id = conn.execute(
        "INSERT INTO users (name, email, password_hash) VALUES ('S', %s, 'x') RETURNING id",
        (f"del-{event['id']}@qmul.ac.uk",),
    ).fetchone()[0]
    conn.execute("INSERT INTO tickets (user_id, event_id) VALUES (%s, %s)", (user_id, event["id"]))

    response = client.delete(f"/api/events/{event['id']}", headers=staff)
    assert response.status_code == 204
    assert response.data == b""
    assert_error(client.get(f"/api/events/{event['id']}"), 404)
    assert conn.execute("SELECT count(*) FROM tickets WHERE user_id = %s", (user_id,)).fetchone()[0] == 0


def test_delete_errors(client, staff, auth_header, make_event):
    event = make_event()
    url = f"/api/events/{event['id']}"
    assert_error(client.delete(url), 401)
    assert_error(client.delete(url, headers=auth_header("student")[0]), 403)
    assert_error(client.delete("/api/events/999999", headers=staff), 404)


# --- Docs -----------------------------------------------------------------------------------

def test_swagger_docs_list_the_events_endpoints(client):
    assert client.get("/api/docs").status_code == 200
    paths = client.get("/api/openapi.json").get_json()["paths"]
    assert {"/api/events", "/api/events/{event_id}"} <= set(paths)


def test_crashes_return_our_error_format_without_details(app):
    app.config["PROPAGATE_EXCEPTIONS"] = False  # behave like production, not like a test

    @app.get("/boom")
    def boom():
        raise RuntimeError("secret internals")

    response = app.test_client().get("/boom")
    assert_error(response, 500, "internal_error")
    assert b"secret" not in response.data
