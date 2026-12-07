"""Password hashing and role checks.

Login tokens are JWTs. Whoever issues them (the login endpoint) must use
create_access_token(identity=str(user.id), additional_claims={"role": user.role}).
"""
from functools import wraps

from flask_jwt_extended import JWTManager, get_jwt, jwt_required
from flask_smorest import abort

from app.errors import error_response

jwt = JWTManager()


@jwt.unauthorized_loader
def _missing_token(reason):
    """No Authorization header, or not a Bearer token."""
    return error_response(401, "unauthorized", "Log in to do this.")


@jwt.invalid_token_loader
def _invalid_token(reason):
    """The token is malformed or its signature is wrong."""
    return error_response(401, "unauthorized", "Your login token is not valid. Log in again.")


@jwt.expired_token_loader
def _expired_token(header, payload):
    """The token is older than JWT_ACCESS_TOKEN_EXPIRES."""
    return error_response(401, "unauthorized", "Your login has expired. Log in again.")


def role_required(role):
    """Allow only logged-in users with this role: 401 without a valid token, 403 with the wrong role.

    The role comes from the token, so a role change takes effect at the next login (tokens last 1 hour).
    """
    def decorator(view):
        @wraps(view)
        @jwt_required()
        def wrapper(*args, **kwargs):
            if get_jwt().get("role") != role:
                abort(403, error="forbidden", message=f"Only {role} can do this.")
            return view(*args, **kwargs)
        return wrapper
    return decorator
