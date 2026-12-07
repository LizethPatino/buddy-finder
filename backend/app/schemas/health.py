"""What GET /api/health returns."""
from marshmallow import Schema, fields


class HealthSchema(Schema):
    """Health check response."""

    status = fields.String(metadata={"example": "ok"})
    pod = fields.String(metadata={"description": "Which copy of the app answered"})
