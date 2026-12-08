"""What the admin endpoints return."""
from marshmallow import Schema, fields

from app.schemas.event import UTCDateTime


class EventStatsSchema(Schema):
    """One row of the event_stats view."""

    event_id = fields.Integer(metadata={"example": 7})
    title = fields.String(metadata={"example": "Winter Social"})
    starts_at = UTCDateTime(metadata={"example": "2026-12-10T19:00:00Z"})
    ticket_count = fields.Integer(metadata={"example": 120})
    optin_count = fields.Integer(metadata={"example": 34})
    looking_count = fields.Integer(metadata={"example": 6})
    group_count = fields.Integer(metadata={"example": 8})


class StatsTotalsSchema(Schema):
    """The per-event counts added up."""

    events = fields.Integer(metadata={"example": 5})
    tickets = fields.Integer(metadata={"example": 410})
    optins = fields.Integer(metadata={"example": 97})
    looking = fields.Integer(metadata={"example": 12})
    groups = fields.Integer(metadata={"example": 23})


class StatsSchema(Schema):
    """Body of GET /api/admin/stats."""

    totals = fields.Nested(StatsTotalsSchema)
    events = fields.List(fields.Nested(EventStatsSchema))
