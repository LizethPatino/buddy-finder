"""What the login and register endpoints accept and return."""
from marshmallow import Schema, fields, validate


class RegisterSchema(Schema):
    """Body of POST /api/auth/register."""

    name = fields.String(required=True, validate=validate.Length(min=1, max=100), metadata={"example": "Sara"})
    email = fields.Email(required=True, metadata={"example": "sara@qmul.ac.uk"})
    # bcrypt only uses the first 72 bytes, so longer passwords are refused
    password = fields.String(required=True, load_only=True, validate=validate.Length(min=8, max=72))


class LoginSchema(Schema):
    """Body of POST /api/auth/login."""

    email = fields.Email(required=True, metadata={"example": "sara@qmul.ac.uk"})
    password = fields.String(required=True, load_only=True)


class UserSchema(Schema):
    """A user as the API returns it. Never includes the password."""

    id = fields.Integer(metadata={"example": 12})
    name = fields.String(metadata={"example": "Sara"})
    email = fields.String(metadata={"example": "sara@qmul.ac.uk"})
    role = fields.String(metadata={"example": "student"})


class TokenSchema(Schema):
    """Answer to a successful login."""

    access_token = fields.String(metadata={"description": "Send it as: Authorization: Bearer <token>"})
    user = fields.Nested(UserSchema)