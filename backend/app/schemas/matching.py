"""What the matching endpoints accept and return."""
from marshmallow import Schema, fields, validate

# The same ids the frontend shows
INTERESTS = ("music", "sport", "gaming", "arts", "food", "socialising", "first_year", "international")


class InterestsSchema(Schema):
    """Answer of GET /api/interests."""

    interests = fields.List(fields.String(), metadata={"example": list(INTERESTS)})


class OptInSchema(Schema):
    """Body of POST /api/events/{id}/optin."""

    interests = fields.List(
        fields.String(validate=validate.OneOf(INTERESTS)),
        required=True,
        validate=validate.Length(min=1, max=len(INTERESTS)),
        metadata={"example": ["music", "food"]},
    )


class MemberSchema(Schema):
    """Someone in my group. First name and interests only: never the email."""

    name = fields.String(metadata={"example": "Sara"})
    interests = fields.List(fields.String(), metadata={"example": ["music", "sport"]})
    is_me = fields.Boolean()


class GroupEventSchema(Schema):
    """The event a group is for."""

    id = fields.Integer(metadata={"example": 7})
    title = fields.String(metadata={"example": "Winter Social"})
    venue = fields.String(metadata={"example": "Mile End Road, London"})
    starts_at = fields.DateTime(metadata={"example": "2026-12-10T19:00:00Z"})
    meeting_point = fields.String(allow_none=True, metadata={"example": "Outside the library"})


class GroupSchema(Schema):
    """My group for one event."""

    id = fields.Integer(metadata={"example": 31})
    event = fields.Nested(GroupEventSchema)
    ready = fields.Boolean(metadata={"description": "True once the group has 3 or more members"})
    members = fields.List(fields.Nested(MemberSchema))