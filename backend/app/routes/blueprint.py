"""Base Blueprint for every group of endpoints, so the docs match how the API behaves."""
from flask_smorest import Blueprint
from webargs.flaskparser import FlaskParser

from app.schemas.error import ErrorSchema


class Parser(FlaskParser):
    """Bad input is a 400 in our API (webargs uses 422 by default)."""

    DEFAULT_VALIDATION_STATUS = 400


class ApiBlueprint(Blueprint):
    """flask-smorest Blueprint with our validation code and login docs."""

    ARGUMENTS_PARSER = Parser()

    def login_required_docs(self):
        """Show the lock in Swagger and document the 401 and 403 answers.

        Put it under @role_required, which does the real check.
        """
        def decorator(view):
            view = self.doc(security=[{"bearerAuth": []}])(view)
            view = self.alt_response(401, schema=ErrorSchema, description="Not logged in")(view)
            view = self.alt_response(403, schema=ErrorSchema, description="Logged in, but not allowed")(view)
            return view
        return decorator

    def not_found_docs(self):
        """Document the 404 answer for endpoints that look something up by id."""
        return self.alt_response(404, schema=ErrorSchema, description="Not found")
