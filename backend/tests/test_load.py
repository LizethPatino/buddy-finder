"""Tests for GET /api/load. No database needed."""
from app import create_app


def make_client():
    """Test client. The database URL is a placeholder and is never used."""
    app = create_app({"TESTING": True, "SQLALCHEMY_DATABASE_URI": "postgresql://unused/unused"})
    return app.test_client()


def test_load_returns_a_total_and_the_pod():
    """Returns 200 with the maths result and the pod name."""
    response = make_client().get("/api/load")

    assert response.status_code == 200
    assert response.get_json()["total"] > 0
    assert response.get_json()["pod"]


def test_load_is_in_the_docs():
    """Shows up in the Swagger docs."""
    response = make_client().get("/api/openapi.json")

    assert "/api/load" in response.get_json()["paths"]
