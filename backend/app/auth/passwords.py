"""Turn passwords into bcrypt hashes and check them. Passwords are never stored."""
import bcrypt


def hash_password(password):
    """Return the bcrypt hash of a password, ready to save."""
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def check_password(password, password_hash):
    """True if the password matches the saved hash."""
    return bcrypt.checkpw(password.encode(), password_hash.encode())