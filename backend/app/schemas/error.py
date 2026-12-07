"""The error body every endpoint returns, so the Swagger docs show the real shape."""
from marshmallow import Schema, fields


class ErrorSchema(Schema):
    """{"error": "not_found", "message": "Event not found."}"""

    error = fields.String(metadata={"description": "Short code a client can check, e.g. not_found"})
    message = fields.String(metadata={"description": "Sentence to show the user"})
