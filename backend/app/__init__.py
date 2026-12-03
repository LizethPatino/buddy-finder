"""Buddy Finder Flask app factory.

Wires up the database, login tokens, the API blueprints and the error format.
"""
import os
from datetime import timedelta

from flask import Flask

from app.extensions import api, db, migrate


def create_app(config=None):
    """Build the Flask app.

    DATABASE_URL is the main connection (the app connects as bf_app).
    ANALYTICS_DATABASE_URL is optional: when set, admin stats can read the
    event_stats view through the read-only bf_analytics role, via
    db.engines["analytics"].
    """
    app = Flask(__name__)
    app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL")
    # Neon closes idle connections when it scales to zero; pre_ping reconnects instead of failing.
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"pool_pre_ping": True, "pool_recycle": 300}
    if os.environ.get("ANALYTICS_DATABASE_URL"):
        app.config["SQLALCHEMY_BINDS"] = {"analytics": os.environ["ANALYTICS_DATABASE_URL"]}
    app.config["JWT_SECRET_KEY"] = os.environ.get("JWT_SECRET_KEY")
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=1)
    app.config.update(
        API_TITLE="Buddy Finder API",
        API_VERSION="v1",
        OPENAPI_VERSION="3.0.3",
        OPENAPI_URL_PREFIX="/api",
        OPENAPI_JSON_PATH="openapi.json",
        OPENAPI_SWAGGER_UI_PATH="/docs",
        OPENAPI_SWAGGER_UI_URL="https://cdn.jsdelivr.net/npm/swagger-ui-dist/",
    )
    app.config.update(config or {})

    from app import models  # noqa: F401  registers the tables for migrations
    from app.auth import jwt
    from app.errors import register_error_handlers
    from app.routes.events import blp as events_blp

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    api.init_app(app)
    api.register_blueprint(events_blp)
    register_error_handlers(app)  # after api.init_app, which installs its own error format

    return app
