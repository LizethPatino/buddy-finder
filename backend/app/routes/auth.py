"""Accounts endpoints: register, log in, and see who I am."""
from flask import request
from flask.views import MethodView
from flask_jwt_extended import get_jwt_identity, jwt_required
from flask_smorest import abort

from app.extensions import db, limiter
from app.models import User
from app.routes.blueprint import ApiBlueprint
from app.schemas.auth import LoginSchema, RegisterSchema, TokenSchema, UserSchema
from app.schemas.error import ErrorSchema
from app.services import accounts

blp = ApiBlueprint(
    "auth",
    __name__,
    url_prefix="/api",
    description="Student accounts, hashed passwords and login tokens",
)


def _email_from_body():
    """Rate-limit key: the email being tried, so one IP can't block everyone."""
    body = request.get_json(silent=True) or {}
    return accounts.normalise_email(str(body.get("email", "")))


@blp.route("/auth/register")
class Register(MethodView):
    """POST /api/auth/register"""

    @blp.arguments(RegisterSchema)
    @blp.response(201, UserSchema)
    @blp.alt_response(409, schema=ErrorSchema, description="Email already registered")
    def post(self, data):
        """Create a student account."""
        try:
            return accounts.register_student(data["name"], data["email"], data["password"])
        except accounts.EmailTaken:
            abort(409, error="email_taken", message="This email already has an account.")


@blp.route("/auth/login")
class Login(MethodView):
    """POST /api/auth/login"""

    decorators = [
        limiter.limit(
            "5 per minute",
            key_func=_email_from_body,
            error_message="Too many login attempts. Wait a minute and try again.",
        )
    ]

    @blp.arguments(LoginSchema)
    @blp.response(200, TokenSchema)
    @blp.alt_response(401, schema=ErrorSchema, description="Wrong email or password")
    @blp.alt_response(429, schema=ErrorSchema, description="Too many attempts, wait a minute")
    def post(self, data):
        """Log in and get a token (valid 1 hour). 5 tries per minute per email."""
        user = accounts.authenticate(data["email"], data["password"])
        if user is None:
            abort(401, error="wrong_credentials", message="Wrong email or password.")
        return {"access_token": accounts.make_token(user), "user": user}


@blp.route("/me")
class Me(MethodView):
    """GET /api/me"""

    @jwt_required()
    @blp.login_required_docs(role_check=False)
    @blp.response(200, UserSchema)
    def get(self):
        """See my own account."""
        user = db.session.get(User, int(get_jwt_identity()))
        if user is None:  # account deleted after the token was issued
            abort(401, error="unauthorized", message="Log in again.")
        return user