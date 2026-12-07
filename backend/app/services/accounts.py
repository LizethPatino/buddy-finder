"""Accounts: create students and check logins. Knows nothing about HTTP."""
from flask_jwt_extended import create_access_token
from sqlalchemy.exc import IntegrityError

from app.auth.passwords import check_password, hash_password
from app.extensions import db
from app.models import User

# Used when the email does not exist, so a wrong email takes as long as a wrong password
_DUMMY_HASH = hash_password("not-a-real-password")


class EmailTaken(Exception):
    """Someone already registered with this email."""


def normalise_email(email):
    """Same email however it is typed: ' Sara@QMUL.ac.uk ' -> 'sara@qmul.ac.uk'."""
    return email.strip().lower()


def register_student(name, email, password):
    """Create a student account. Raises EmailTaken if the email is in use."""
    user = User(
        name=name.strip(),
        email=normalise_email(email),
        password_hash=hash_password(password),
        role="student",
    )
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:  # the database refuses a second account with the same email
        db.session.rollback()
        raise EmailTaken()
    return user


def authenticate(email, password):
    """Return the user if email and password match, otherwise None."""
    user = db.session.scalar(db.select(User).where(User.email == normalise_email(email)))
    password_hash = user.password_hash if user else _DUMMY_HASH
    if check_password(password, password_hash) and user:
        return user
    return None


def make_token(user):
    """Login token. The role goes inside it, so role_required can check it."""
    return create_access_token(identity=str(user.id), additional_claims={"role": user.role})