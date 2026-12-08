"""Matching: put a student into the best group for an event. Knows nothing about HTTP."""
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import BuddyGroup, Event, OptIn, Ticket, User

GROUP_MAX = 4
GROUP_READY = 3


class NoTicket(Exception):
    """The student has no ticket for this event."""


class AlreadyOptedIn(Exception):
    """The student already joined Buddy Finder for this event."""


class NotOptedIn(Exception):
    """The student hasn't joined Buddy Finder for this event."""


def opt_in(user_id, event_id, interests):
    """Join Buddy Finder for an event and return the student's group, ready to show."""
    if not db.session.scalar(db.select(Ticket).where(Ticket.user_id == user_id, Ticket.event_id == event_id)):
        raise NoTicket()
    if _find_optin(user_id, event_id):
        raise AlreadyOptedIn()

    full_groups = set()
    for _ in range(3):  # another pod may fill the group first: then try the next best one
        group_id = _best_group(event_id, set(interests), exclude=full_groups)
        if group_id is None:
            group = BuddyGroup(event_id=event_id)
            db.session.add(group)
            db.session.flush()  # gets the new group's id
            group_id = group.id
        db.session.add(OptIn(user_id=user_id, event_id=event_id, interests=list(interests), group_id=group_id))
        try:
            db.session.commit()
            return group_view(db.session.get(BuddyGroup, group_id), user_id)
        except IntegrityError:  # group full (trigger) or a double click (one opt-in per event)
            db.session.rollback()
            if _find_optin(user_id, event_id):
                raise AlreadyOptedIn()
            full_groups.add(group_id)
    raise RuntimeError("Could not find a group, try again")


def leave(user_id, event_id):
    """Leave Buddy Finder for an event. A group left with nobody in it is deleted."""
    optin = _find_optin(user_id, event_id)
    if optin is None:
        raise NotOptedIn()
    group_id = optin.group_id
    db.session.delete(optin)
    db.session.flush()  # so the count below no longer sees this student

    if group_id is not None and not db.session.scalar(
        db.select(OptIn.id).where(OptIn.group_id == group_id).limit(1)
    ):
        db.session.delete(db.session.get(BuddyGroup, group_id))
    db.session.commit()


def _find_optin(user_id, event_id):
    """The student's opt-in for this event, or None."""
    return db.session.scalar(db.select(OptIn).where(OptIn.user_id == user_id, OptIn.event_id == event_id))


def _best_group(event_id, interests, exclude):
    """The open group sharing the most interests (at least 1). Ties go to the bigger group."""
    rows = db.session.execute(
        db.select(OptIn.group_id, OptIn.interests).where(
            OptIn.event_id == event_id, OptIn.group_id.is_not(None), OptIn.membership != "declined"
        )
    ).all()

    groups = {}  # group id -> (members, all their interests)
    for group_id, member_interests in rows:
        members, group_interests = groups.get(group_id, (0, set()))
        groups[group_id] = (members + 1, group_interests | set(member_interests))

    best, best_score = None, (0, 0)
    for group_id, (members, group_interests) in groups.items():
        if members >= GROUP_MAX or group_id in exclude:
            continue
        score = (len(interests & group_interests), members)
        if score[0] >= 1 and score > best_score:
            best, best_score = group_id, score
    return best


def my_groups(user_id):
    """Every group the student is in, soonest event first, ready to show."""
    groups = db.session.scalars(
        db.select(BuddyGroup).join(OptIn, OptIn.group_id == BuddyGroup.id).where(OptIn.user_id == user_id)
    ).all()
    views = [group_view(group, user_id) for group in groups]
    return sorted(views, key=lambda view: view["event"].starts_at)


def group_view(group, user_id):
    """A group as the student sees it: the event, whether it's ready, and its members."""
    members = db.session.execute(
        db.select(User.id, User.name, OptIn.interests)
        .join(OptIn, OptIn.user_id == User.id)
        .where(OptIn.group_id == group.id, OptIn.membership != "declined")
        .order_by(OptIn.created_at)
    ).all()
    return {
        "id": group.id,
        "event": db.session.get(Event, group.event_id),
        "ready": len(members) >= GROUP_READY,
        "members": [
            {"name": _first_name(name), "interests": interests, "is_me": member_id == user_id}
            for member_id, name, interests in members
        ],
    }


def _first_name(name):
    """'Sara Lopez' -> 'Sara'. Only the first name is shown to other students."""
    return name.split()[0] if name.split() else name

