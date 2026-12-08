"""Matching endpoints: the interests list, joining Buddy Finder for an event, and my groups."""
from flask.views import MethodView
from flask_jwt_extended import get_jwt_identity, jwt_required
from flask_smorest import abort

from app.auth import role_required
from app.extensions import db
from app.models import Event
from app.routes.blueprint import ApiBlueprint
from app.schemas.error import ErrorSchema
from app.schemas.matching import INTERESTS, GroupSchema, InterestsSchema, OptInSchema
from app.services import matching

blp = ApiBlueprint(
    "matching",
    __name__,
    url_prefix="/api",
    description="Pick interests, join a group with shared interests, or leave it",
)


@blp.route("/interests")
class Interests(MethodView):
    """GET /api/interests"""

    @blp.response(200, InterestsSchema)
    def get(self):
        """The interests a student can pick."""
        return {"interests": list(INTERESTS)}


@blp.route("/events/<int:event_id>/optin")
class OptInToEvent(MethodView):
    """POST and DELETE /api/events/{id}/optin"""

    @role_required("student")
    @blp.login_required_docs()
    @blp.not_found_docs()
    @blp.arguments(OptInSchema)
    @blp.response(201, GroupSchema)
    @blp.alt_response(409, schema=ErrorSchema, description="Already joined Buddy Finder for this event")
    def post(self, data, event_id):
        """Join Buddy Finder for an event and get matched into a group straight away. Needs a ticket."""
        if db.session.get(Event, event_id) is None:
            abort(404, error="not_found", message="Event not found.")
        try:
            return matching.opt_in(int(get_jwt_identity()), event_id, data["interests"])
        except matching.NoTicket:
            abort(403, error="no_ticket", message="You need a ticket for this event to join Buddy Finder.")
        except matching.AlreadyOptedIn:
            abort(409, error="already_joined", message="You already joined Buddy Finder for this event.")

        
    @role_required("student")
    @blp.login_required_docs()
    @blp.not_found_docs()
    @blp.response(204)
    def delete(self, event_id):
        """Leave Buddy Finder for an event. A group left with nobody in it is removed."""
        try:
            matching.leave(int(get_jwt_identity()), event_id)
        except matching.NotOptedIn:
            abort(404, error="not_found", message="You haven't joined Buddy Finder for this event.")    


@blp.route("/me/groups")
class MyGroups(MethodView):
    """GET /api/me/groups"""

    @jwt_required()
    @blp.login_required_docs(role_check=False)
    @blp.response(200, GroupSchema(many=True))
    def get(self):
        """My groups, soonest event first. Members show first name and interests only."""
        return matching.my_groups(int(get_jwt_identity()))