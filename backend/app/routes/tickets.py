"""Tickets: the simulated Native "ticket claimed" webhook, and a student's own tickets.

In production Native (the Students' Union ticket site) would call the webhook when a student
claims a ticket. For the demo we call it ourselves (curl or Postman) with the shared secret.
"""
import hmac

from flask import current_app, request
from flask.views import MethodView
from flask_jwt_extended import get_jwt_identity, jwt_required
from flask_smorest import abort
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import Event, Ticket, User
from app.routes.blueprint import ApiBlueprint
from app.schemas.error import ErrorSchema
from app.schemas.ticket import TicketClaimSchema, TicketSchema
from app.services.accounts import normalise_email

blp = ApiBlueprint(
    "tickets",
    __name__,
    url_prefix="/api",
    description="Tickets from Native, the SU ticket site (simulated webhook with a shared secret)",
)


def _ticket_view(ticket, event):
    """A ticket with its event, ready for TicketSchema."""
    return {"id": ticket.id, "claimed_at": ticket.claimed_at, "event": event}


@blp.route("/webhooks/native/ticket-claimed")
class TicketClaimed(MethodView):
    """POST /api/webhooks/native/ticket-claimed"""

    @blp.doc(parameters=[{"in": "header", "name": "X-Native-Secret", "required": True, "schema": {"type": "string"}}])
    @blp.arguments(TicketClaimSchema)
    @blp.response(201, TicketSchema)
    @blp.alt_response(401, schema=ErrorSchema, description="Missing or wrong shared secret")
    @blp.alt_response(404, schema=ErrorSchema, description="Unknown student or event")
    @blp.alt_response(409, schema=ErrorSchema, description="Ticket already claimed")
    def post(self, data):
        """Native says a student claimed a ticket: save it, so they can join Buddy Finder for that event."""
        expected = current_app.config.get("NATIVE_WEBHOOK_SECRET")
        given = request.headers.get("X-Native-Secret", "")
        # No secret configured means the webhook is off. compare_digest avoids leaking the secret through timing.
        if not expected or not hmac.compare_digest(given.encode(), expected.encode()):
            abort(401, error="unauthorized", message="Missing or wrong X-Native-Secret header.")

        user = db.session.scalar(db.select(User).where(db.func.lower(User.email) == normalise_email(data["email"])))
        if user is None:
            abort(404, error="not_found", message="No Buddy Finder account with that email.")
        event = db.session.get(Event, data["event_id"])
        if event is None:
            abort(404, error="not_found", message="Event not found.")

        ticket = Ticket(user_id=user.id, event_id=event.id)
        db.session.add(ticket)
        try:
            db.session.commit()
        except IntegrityError:  # one ticket per student per event
            db.session.rollback()
            abort(409, error="already_claimed", message="This student already has a ticket for this event.")
        return _ticket_view(ticket, event)


@blp.route("/me/tickets")
class MyTickets(MethodView):
    """GET /api/me/tickets"""

    @jwt_required()
    @blp.login_required_docs(role_check=False)
    @blp.response(200, TicketSchema(many=True))
    def get(self):
        """My tickets, soonest event first."""
        rows = db.session.execute(
            db.select(Ticket, Event)
            .join(Event, Ticket.event_id == Event.id)
            .where(Ticket.user_id == int(get_jwt_identity()))
            .order_by(Event.starts_at, Event.id)
        ).all()
        return [_ticket_view(ticket, event) for ticket, event in rows]
