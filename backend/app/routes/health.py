"""Health check: Kubernetes calls it to know the app is alive."""
import socket

from flask.views import MethodView
from flask_smorest import Blueprint

from app.schemas.health import HealthSchema

blp = Blueprint("health", __name__, url_prefix="/api/health", description="Health check")


@blp.route("")
class Health(MethodView):
    """GET /api/health"""

    @blp.response(200, HealthSchema)
    def get(self):
        """Say the app is running. No database needed."""
        # In Kubernetes the hostname is the pod name
        return {"status": "ok", "pod": socket.gethostname()}
