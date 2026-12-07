"""Tests for register, login and /me."""
import uuid


def new_email():
    """A different email each time, so tests never clash."""
    return f"{uuid.uuid4().hex[:8]}@qmul.ac.uk"


def register(client, email, password="secret123", name="Sara"):
    """Call the register endpoint and return the response."""
    return client.post("/api/auth/register", json={"name": name, "email": email, "password": password})


def login(client, email, password="secret123"):
    """Call the login endpoint and return the response."""
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_register_creates_a_student_with_a_hashed_password(client, connect):
    """Register returns the user without the password, and the database keeps only a bcrypt hash."""
    email = new_email()

    response = register(client, email.upper())

    assert response.status_code == 201
    body = response.get_json()
    assert body["email"] == email  # saved in lowercase
    assert body["role"] == "student"
    assert "password" not in body and "password_hash" not in body

    saved = connect().execute("SELECT password_hash FROM users WHERE email = %s", (email,)).fetchone()[0]
    assert saved.startswith("$2b$")  # bcrypt
    assert "secret123" not in saved


def test_register_twice_with_the_same_email_is_409(client):
    """The same email can't have two accounts."""
    email = new_email()
    register(client, email)

    response = register(client, email)

    assert response.status_code == 409
    assert response.get_json()["error"] == "email_taken"


def test_register_with_a_short_password_is_400(client):
    """Passwords need at least 8 characters."""
    response = register(client, new_email(), password="short")

    assert response.status_code == 400


def test_login_returns_a_token_that_works_on_me(client):
    """Log in, then use the token to see my own account."""
    email = new_email()
    register(client, email)

    token = login(client, email).get_json()["access_token"]
    response = client.get("/api/me", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    assert response.get_json()["email"] == email


def test_wrong_password_and_unknown_email_give_the_same_answer(client):
    """Don't reveal which emails are registered."""
    email = new_email()
    register(client, email)

    wrong_password = login(client, email, password="wrong-pass")
    unknown_email = login(client, new_email(), password="wrong-pass")

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.get_json() == unknown_email.get_json()


def test_sixth_login_attempt_in_a_minute_is_429(client):
    """5 tries per minute per email. Other emails are not blocked."""
    email = new_email()
    for _ in range(5):
        login(client, email, password="wrong-pass")

    response = login(client, email, password="wrong-pass")

    assert response.status_code == 429
    assert response.get_json()["error"] == "too_many_requests"
    assert login(client, new_email(), password="wrong-pass").status_code == 401


def test_a_student_token_cannot_create_events(client):
    """Students are logged in but are not staff, so they get 403."""
    email = new_email()
    register(client, email)
    token = login(client, email).get_json()["access_token"]

    response = client.post(
        "/api/events",
        headers={"Authorization": f"Bearer {token}"},
        json={"title": "Quiz", "venue": "The Hive", "starts_at": "2026-12-10T19:00:00Z"},
    )

    assert response.status_code == 403


def test_me_without_a_token_is_401(client):
    """/me needs a login."""
    assert client.get("/api/me").status_code == 401