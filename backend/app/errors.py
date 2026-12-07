"""One JSON error format for the whole API: {"error": "...", "message": "..."}."""
import logging

from flask import jsonify
from werkzeug.exceptions import HTTPException

log = logging.getLogger(__name__)

# Bad input is always a 400 for our clients, whatever stage caught it (webargs uses 422).
CODES = {400: "invalid_request", 422: "invalid_request"}


def error_response(status, error, message):
    """Build a JSON error response in our format."""
    return jsonify(error=error, message=message), status


def _flatten(messages, prefix=""):
    """Turn webargs' nested {"json": {"title": ["Missing data."]}} into 'title: Missing data.'"""
    if isinstance(messages, dict):
        parts = []
        for key, value in messages.items():
            # Skip the location level ("json", "query") so the field name comes first.
            name = "" if key in ("json", "query", "_schema") else f"{prefix}{key}"
            parts.append(_flatten(value, f"{name}." if name else ""))
        return " ".join(parts)
    text = " ".join(str(m) for m in messages) if isinstance(messages, list) else str(messages)
    return f"{prefix[:-1]}: {text}" if prefix else text


def handle_http_exception(exc):
    """Format every HTTP error, including flask-smorest's abort(code, message=..., error=...)."""
    data = getattr(exc, "data", None) or {}
    status = 400 if exc.code == 422 else exc.code
    error = data.get("error") or CODES.get(exc.code) or exc.name.lower().replace(" ", "_")
    if "messages" in data:  # validation errors from webargs
        message = _flatten(data["messages"])
    else:
        message = data.get("message") or exc.description
    return error_response(status, error, message)


def handle_unexpected(exc):
    """Log crashes and return a 500 without leaking details."""
    log.exception("Unhandled error")
    return error_response(500, "internal_error", "Something went wrong on our side.")


def register_error_handlers(app):
    """Install the handlers. Call after flask-smorest's Api is set up, so ours win."""
    app.register_error_handler(HTTPException, handle_http_exception)
    app.register_error_handler(Exception, handle_unexpected)
