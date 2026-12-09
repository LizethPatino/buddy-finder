"""API endpoints. One file per group of endpoints."""
from app.routes.admin import blp as admin_blp
from app.routes.auth import blp as auth_blp
from app.routes.events import blp as events_blp
from app.routes.health import blp as health_blp
from app.routes.load import blp as load_blp
from app.routes.matching import blp as matching_blp
from app.routes.tickets import blp as tickets_blp


def register_blueprints(api):
    """Add every group of endpoints to the API. New groups go here.

    The order is the order Swagger shows them, which follows a student's journey.
    """
    api.register_blueprint(health_blp)
    api.register_blueprint(load_blp)
    api.register_blueprint(auth_blp)
    api.register_blueprint(events_blp)
    api.register_blueprint(tickets_blp)  # a ticket comes before joining a group
    api.register_blueprint(matching_blp)
    api.register_blueprint(admin_blp)