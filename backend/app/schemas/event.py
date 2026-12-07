"""What the events endpoints accept and return."""
from datetime import timezone

from marshmallow import Schema, ValidationError, fields, validate, validates_schema


class UTCDateTime(fields.AwareDateTime):
    """Always returns times in UTC, whatever timezone the database session uses."""

    def _serialize(self, value, attr, obj, **kwargs):
        """Convert to UTC before formatting."""
        return super()._serialize(value and value.astimezone(timezone.utc), attr, obj, **kwargs)


class EventInSchema(Schema):
    """Body of POST and PUT. PUT replaces the event, so it needs the same fields as POST."""

    title = fields.String(required=True, validate=validate.Length(min=1, max=200), metadata={"example": "Winter Social"})
    venue = fields.String(required=True, validate=validate.Length(min=1, max=200), metadata={"example": "The Hive, Mile End"})
    # A timezone is required: "19:00" alone is ambiguous between GMT and BST.
    starts_at = fields.AwareDateTime(required=True, metadata={"example": "2026-12-10T19:00:00Z"})
    meeting_point = fields.String(
        load_default=None, allow_none=True, validate=validate.Length(max=200),
        metadata={"example": "Outside the library"},
    )
    native_url = fields.URL(
        load_default=None, allow_none=True, validate=validate.Length(max=500),
        metadata={"example": "https://www.qmsu.org/events/winter-social"},
    )


class EventSchema(Schema):
    """One event as the API returns it."""

    id = fields.Integer(metadata={"example": 7})
    title = fields.String(metadata={"example": "Winter Social"})
    venue = fields.String(metadata={"example": "The Hive, Mile End"})
    latitude = fields.Float(allow_none=True, metadata={"example": 51.5246})
    longitude = fields.Float(allow_none=True, metadata={"example": -0.0402})
    starts_at = UTCDateTime(metadata={"example": "2026-12-10T19:00:00Z"})
    meeting_point = fields.String(allow_none=True, metadata={"example": "Outside the library"})
    native_url = fields.String(allow_none=True, metadata={"example": "https://www.qmsu.org/events/winter-social"})
    weather = fields.Raw(allow_none=True, metadata={"example": {"temperature_c": 6, "summary": "Light rain"}})
    weather_updated_at = UTCDateTime(allow_none=True, metadata={"example": "2026-12-10T12:00:00Z"})
    looking_count = fields.Integer(metadata={"description": "Students still looking for a group", "example": 5})


class EventQuerySchema(Schema):
    """Filters for GET /api/events. Dates without a timezone are read as UTC."""

    from_ = fields.AwareDateTime(data_key="from", default_timezone=timezone.utc)
    to = fields.AwareDateTime(default_timezone=timezone.utc)
    page = fields.Integer(load_default=1, validate=validate.Range(min=1))
    per_page = fields.Integer(load_default=20, validate=validate.Range(min=1, max=100))

    @validates_schema
    def _from_before_to(self, data, **kwargs):
        """Reject a range that ends before it starts."""
        if data.get("from_") and data.get("to") and data["from_"] > data["to"]:
            raise ValidationError("'from' must be before 'to'.", "to")


class EventPageSchema(Schema):
    """One page of events, plus what the client needs to show page links."""

    items = fields.List(fields.Nested(EventSchema))
    page = fields.Integer()
    per_page = fields.Integer()
    total = fields.Integer()
