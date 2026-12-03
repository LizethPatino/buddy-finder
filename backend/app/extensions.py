"""Shared Flask extensions, created once and bound to the app in create_app()."""
from flask_migrate import Migrate
from flask_smorest import Api
from flask_sqlalchemy import SQLAlchemy

from app.schemas.error import ErrorSchema


class BuddyApi(Api):
    """flask-smorest's Api, documenting our {"error", "message"} format instead of its own."""

    ERROR_SCHEMA = ErrorSchema


db = SQLAlchemy()
migrate = Migrate()
api = BuddyApi()  # REST endpoints plus the Swagger docs at /api/docs
