"""Tests for settings read from the environment."""
import importlib

import app.config


def test_analytics_connection_reconnects_like_the_main_one(monkeypatch):
    """Neon closes idle connections: the analytics bind needs pool_pre_ping too, or stats 500 after a pause."""
    monkeypatch.setenv("ANALYTICS_DATABASE_URL", "postgresql://bf_analytics:x@db.example/neondb")
    try:
        bind = importlib.reload(app.config).Config.SQLALCHEMY_BINDS["analytics"]
        assert bind["url"] == "postgresql://bf_analytics:x@db.example/neondb"
        assert bind["pool_pre_ping"] is True
        assert bind["pool_recycle"] == 300
    finally:
        monkeypatch.undo()
        importlib.reload(app.config)
