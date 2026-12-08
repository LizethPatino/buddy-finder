"""What the ticket endpoints accept and return."""
from marshmallow import Schema, fields

from app.schemas.event import UTCDateTime


class TicketClaimSchema(Schema):
    """Body Native sends when a student claims a ticket."""

    email = fields.Email(required=True, metadata={"example": "sara@qmul.ac.uk"})
    event_id = fields.Integer(required=True, strict=True, metadata={"example": 7})


class TicketEventSchema(Schema):
    """The event a ticket is for."""

    id = fields.Integer(metadata={"example": 7})
    title = fields.String(metadata={"example": "Winter Social"})
    venue = fields.String(metadata={"example": "Students' Union, Mile End"})
    starts_at = UTCDateTime(metadata={"example": "2026-12-10T19:00:00Z"})


class TicketSchema(Schema):
    """A student's ticket."""

    id = fields.Integer(metadata={"example": 41})
    claimed_at = UTCDateTime(metadata={"example": "2026-12-08T16:05:00Z"})
    event = fields.Nested(TicketEventSchema)
