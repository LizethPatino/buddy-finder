"""Database tables. See docs/database.md for the rules each table enforces."""
from sqlalchemy import func, select
from sqlalchemy.orm import column_property

from app.models.event import Event
from app.models.group import BuddyGroup, OptIn
from app.models.ticket import Ticket
from app.models.user import User

# Students who opted in to the event but have no group yet. Read-only, computed by the database
# on every event load (cheap: optins.event_id is indexed). Defined here because it needs both tables.
Event.looking_count = column_property(
    select(func.count(OptIn.id))
    .where(OptIn.event_id == Event.id, OptIn.group_id.is_(None))
    .correlate_except(OptIn)
    .scalar_subquery()
)

__all__ = ["User", "Event", "Ticket", "BuddyGroup", "OptIn"]
