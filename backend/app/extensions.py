"""Shared Flask extensions, created once and bound to the app in create_app()."""
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_migrate import Migrate
from flask_smorest import Api
from flask_sqlalchemy import SQLAlchemy

from app.schemas.error import ErrorSchema


class BuddyApi(Api):
    """flask-smorest's Api, documenting our {"error", "message"} format instead of its own."""

    ERROR_SCHEMA = ErrorSchema
    DEFAULT_ERROR_RESPONSE_NAME = None  # list only the errors each endpoint really returns


db = SQLAlchemy()
migrate = Migrate()
api = BuddyApi()  # REST endpoints plus the Swagger docs at /api/docs
limiter = Limiter(get_remote_address)  # each limit picks its own key (login uses the email)