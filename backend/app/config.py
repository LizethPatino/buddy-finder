"""App settings, read from environment variables.

Locally they come from the .env file. In Kubernetes they come from a Secret.
No passwords or keys are written here.
"""
import os
from datetime import timedelta

from dotenv import load_dotenv

load_dotenv()  # reads .env when running locally


class Config:
    """Default settings. Tests can override any of them."""

    # Database (the API connects as bf_app)
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL")
    # Reconnect if Neon closed the connection while sleeping
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True, "pool_recycle": 300}
    # Optional read-only connection for the admin stats. Extra binds don't inherit
    # SQLALCHEMY_ENGINE_OPTIONS, so the same reconnect options are repeated here.
    SQLALCHEMY_BINDS = (
        {"analytics": {"url": os.environ["ANALYTICS_DATABASE_URL"], **SQLALCHEMY_ENGINE_OPTIONS}}
        if os.environ.get("ANALYTICS_DATABASE_URL")
        else {}
    )

    # Shared secret Native sends with the "ticket claimed" webhook (webhook is off if unset)
    NATIVE_WEBHOOK_SECRET = os.environ.get("NATIVE_WEBHOOK_SECRET")

    # Login tokens last 1 hour
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)

    # Login attempts are counted in each pod's memory (known limitation, see docs)
    RATELIMIT_STORAGE_URI = "memory://"

    # API docs at /api/docs
    API_TITLE = "Buddy Finder API"
    API_VERSION = "v1"
    OPENAPI_VERSION = "3.0.3"
    OPENAPI_URL_PREFIX = "/api"
    OPENAPI_JSON_PATH = "openapi.json"
    OPENAPI_SWAGGER_UI_PATH = "/docs"
    OPENAPI_SWAGGER_UI_URL = "https://cdn.jsdelivr.net/npm/swagger-ui-dist/"
    # Swagger page: groups closed, no schema list at the bottom, token kept after a refresh
    OPENAPI_SWAGGER_UI_CONFIG = {
        "docExpansion": "list",
        "defaultModelsExpandDepth": -1,
        "persistAuthorization": True,
        "displayRequestDuration": True,
    }
    API_SPEC_OPTIONS = {
        "info": {
            "description": (
                "Buddy Finder puts students going to the same Students' Union event "
                "into small groups with shared interests.\n\n"
                "**Login:** endpoints with a lock need a token. "
                "Log in, then click **Authorize** and paste the token.\n\n"
                '**Errors** always look like `{"error": "not_found", "message": "Event not found."}`.'
            )
        },
        "components": {
            "securitySchemes": {"bearerAuth": {"type": "http", "scheme": "bearer", "bearerFormat": "JWT"}}
        },
    }
