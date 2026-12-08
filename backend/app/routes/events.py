"""Events endpoints: anyone can read events, only Students' Union staff can change them."""
from flask import url_for
from flask.views import MethodView
from flask_jwt_extended import get_jwt_identity
from flask_smorest import abort

from app.auth import role_required
from app.extensions import db
from app.models import Event
from app.routes.blueprint import ApiBlueprint
from app.schemas.event import EventInSchema, EventPageSchema, EventQuerySchema, EventSchema
from app.services import geocoding, weather

blp = ApiBlueprint(
    "events",
    __name__,
    url_prefix="/api/events",
    description="Full CRUD for events, with map location and weather from external APIs",
)


def _get_event(event_id):
    """Return the event or stop with a 404."""
    event = db.session.get(Event, event_id)
    if event is None:
        abort(404, error="not_found", message="Event not found.")
    return event


def _locate(event):
    """Find the venue on the map and forget the old weather (it was for the old place)."""
    coordinates = geocoding.find_coordinates(event.venue)
    event.latitude, event.longitude = coordinates if coordinates else (None, None)
    event.weather, event.weather_updated_at = None, None


@blp.route("")
class Events(MethodView):
    """The list of events."""

    @blp.arguments(EventQuerySchema, location="query")
    @blp.response(200, EventPageSchema)
    def get(self, args):
        """List events, soonest first. Filter with from/to (ISO 8601, e.g. 2026-12-01T00:00:00Z)."""
        query = db.select(Event).order_by(Event.starts_at, Event.id)
        if args.get("from_"):
            query = query.where(Event.starts_at >= args["from_"])
        if args.get("to"):
            query = query.where(Event.starts_at <= args["to"])
        page = db.paginate(query, page=args["page"], per_page=args["per_page"], error_out=False)
        return {"items": page.items, "page": page.page, "per_page": page.per_page, "total": page.total}

    @role_required("staff")  # outermost, so a missing login is a 401 before any validation
    @blp.login_required_docs()
    @blp.arguments(EventInSchema)
    @blp.response(201, EventSchema)
    def post(self, data):
        """Create an event (staff only)."""
        event = Event(**data, created_by=int(get_jwt_identity()))
        _locate(event)
        db.session.add(event)
        db.session.commit()
        return event, {"Location": url_for("events.EventById", event_id=event.id)}


@blp.route("/<int:event_id>")
class EventById(MethodView):
    """One event."""

    @blp.not_found_docs()
    @blp.response(200, EventSchema)
    def get(self, event_id):
        """Get one event, with its weather (refreshed at most once an hour) and how many students are still looking."""
        event = _get_event(event_id)
        weather.refresh_weather(event)
        return event

    @role_required("staff")
    @blp.login_required_docs()
    @blp.not_found_docs()
    @blp.arguments(EventInSchema)
    @blp.response(200, EventSchema)
    def put(self, data, event_id):
        """Replace an event's details (staff only). Fields left out are cleared."""
        event = _get_event(event_id)
        venue_changed = data["venue"] != event.venue
        time_changed = data["starts_at"] != event.starts_at
        for field, value in data.items():
            setattr(event, field, value)
        if venue_changed:
            _locate(event)
        elif time_changed:
            event.weather, event.weather_updated_at = None, None  # forecast was for the old time
        db.session.commit()
        return event

    @role_required("staff")
    @blp.login_required_docs()
    @blp.not_found_docs()
    @blp.response(204)
    def delete(self, event_id):
        """Delete an event. Its tickets, groups and opt-ins go with it (staff only)."""
        db.session.delete(_get_event(event_id))
        db.session.commit()