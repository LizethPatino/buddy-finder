"""Tests for the simulated Native "ticket claimed" webhook and GET /api/me/tickets."""
import uuid

import pytest

WEBHOOK = "/api/webhooks/native/ticket-claimed"
NATIVE = {"X-Native-Secret": "test-native-secret"}


@pytest.fixture
def student(connect):
    """A student with no tickets. Returns (user_id, email)."""
    email = f"nadia-{uuid.uuid4().hex[:8]}@qmul.ac.uk"
    user_id = connect().execute(
        "INSERT INTO users (name, email, password_hash) VALUES ('Nadia', %s, 'x') RETURNING id", (email,)
    ).fetchone()[0]
    return user_id, email


@pytest.fixture
def event(connect):
    """An event id."""
    return connect().execute(
        "INSERT INTO events (title, venue, starts_at) VALUES ('Quiz', 'The Hub', '2026-12-11T19:30:00Z') RETURNING id"
    ).fetchone()[0]


def test_native_gives_a_student_a_ticket(client, student, event, connect):
    user_id, email = student
    response = client.post(WEBHOOK, json={"email": email, "event_id": event}, headers=NATIVE)

    assert response.status_code == 201
    body = response.get_json()
    assert body["event"]["id"] == event and body["event"]["title"] == "Quiz"
    assert body["claimed_at"]
    count = connect().execute("SELECT count(*) FROM tickets WHERE user_id = %s AND event_id = %s", (user_id, event))
    assert count.fetchone()[0] == 1


def test_email_matches_whatever_the_case(client, student, event):
    response = client.post(WEBHOOK, json={"email": student[1].upper(), "event_id": event}, headers=NATIVE)
    assert response.status_code == 201


@pytest.mark.parametrize("headers", [{}, {"X-Native-Secret": "wrong"}])
def test_webhook_needs_the_shared_secret(client, student, event, headers):
    response = client.post(WEBHOOK, json={"email": student[1], "event_id": event}, headers=headers)
    assert response.status_code == 401
    assert response.get_json()["error"] == "unauthorized"


def test_webhook_is_off_when_no_secret_is_set(app, student, event):
    app.config["NATIVE_WEBHOOK_SECRET"] = None
    response = app.test_client().post(WEBHOOK, json={"email": student[1], "event_id": event}, headers={"X-Native-Secret": ""})
    assert response.status_code == 401


def test_unknown_student_or_event_is_404(client, student, event):
    assert client.post(WEBHOOK, json={"email": "nobody@qmul.ac.uk", "event_id": event}, headers=NATIVE).status_code == 404
    assert client.post(WEBHOOK, json={"email": student[1], "event_id": 999999}, headers=NATIVE).status_code == 404


def test_claiming_twice_is_409(client, student, event):
    client.post(WEBHOOK, json={"email": student[1], "event_id": event}, headers=NATIVE)
    response = client.post(WEBHOOK, json={"email": student[1], "event_id": event}, headers=NATIVE)
    assert response.status_code == 409
    assert response.get_json()["error"] == "already_claimed"


def test_bad_body_is_400(client):
    assert client.post(WEBHOOK, json={"email": "not-an-email"}, headers=NATIVE).status_code == 400


def test_a_ticket_lets_the_student_opt_in(client, auth_header, event, connect):
    headers, user_id = auth_header("student")
    email = connect().execute("SELECT email FROM users WHERE id = %s", (user_id,)).fetchone()[0]
    optin = f"/api/events/{event}/optin"

    assert client.post(optin, json={"interests": ["music"]}, headers=headers).status_code == 403
    client.post(WEBHOOK, json={"email": email, "event_id": event}, headers=NATIVE)
    assert client.post(optin, json={"interests": ["music"]}, headers=headers).status_code == 201


def test_my_tickets_lists_only_mine(client, auth_header, event, student, connect):
    headers, user_id = auth_header("student")
    conn = connect()
    conn.execute("INSERT INTO tickets (user_id, event_id) VALUES (%s, %s)", (user_id, event))
    conn.execute("INSERT INTO tickets (user_id, event_id) VALUES (%s, %s)", (student[0], event))

    body = client.get("/api/me/tickets", headers=headers).get_json()

    assert [t["event"]["id"] for t in body] == [event]
    assert body[0]["event"]["venue"] == "The Hub"


def test_my_tickets_needs_a_login(client):
    assert client.get("/api/me/tickets").status_code == 401
