"""Health check: Kubernetes calls it to know the app is alive."""
import socket

from flask.views import MethodView

from app.routes.blueprint import ApiBlueprint
from app.schemas.health import HealthSchema

blp = ApiBlueprint(
    "health",
    __name__,
    url_prefix="/api/health",
    description="Which pod answered. Call it many times under load to see scaling",
)


@blp.route("")
class Health(MethodView):
    """GET /api/health"""

    @blp.response(200, HealthSchema)
    def get(self):
        """Say the app is running. No database needed."""
        # In Kubernetes the hostname is the pod name
        return {"status": "ok", "pod": socket.gethostname()}
