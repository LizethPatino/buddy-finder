"""Tests for GET /api/health. No database needed."""
from app import create_app


def make_client():
    """Test client. The database URL is a placeholder and is never used."""
    app = create_app({"TESTING": True, "SQLALCHEMY_DATABASE_URI": "postgresql://unused/unused"})
    return app.test_client()


def test_health_returns_ok():
    """Returns 200 with status ok and the pod name."""
    response = make_client().get("/api/health")

    assert response.status_code == 200
    assert response.get_json()["status"] == "ok"
    assert response.get_json()["pod"]


def test_health_is_in_the_docs():
    """Shows up in the Swagger docs."""
    response = make_client().get("/api/openapi.json")

    assert "/api/health" in response.get_json()["paths"]
