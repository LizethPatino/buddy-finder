"""Builds the Flask app."""
from flask import Flask

from app.config import Config
from app.extensions import api, db, migrate, limiter


def create_app(config=None):
    """Create the app. Tests can pass a dict to change settings."""
    app = Flask(__name__)
    app.config.from_object(Config)
    app.config.update(config or {})

    from app import models  # noqa: F401  so migrations see the tables
    from app.auth import jwt
    from app.errors import register_error_handlers
    from app.routes import register_blueprints

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    limiter.init_app(app)
    api.init_app(app)
    register_blueprints(api)
    register_error_handlers(app)  # last, so our error format wins

    return app
