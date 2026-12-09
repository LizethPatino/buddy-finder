"""What GET /api/load returns."""
from marshmallow import Schema, fields


class LoadSchema(Schema):
    """Load check response."""

    total = fields.Integer(metadata={"description": "Result of the maths, not useful on its own"})
    pod = fields.String(metadata={"description": "Which copy of the app did the work"})
