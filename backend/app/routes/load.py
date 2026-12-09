"""Busy endpoint used to drive the autoscaling demo. Not part of the product."""
import socket

from flask.views import MethodView

from app.routes.blueprint import ApiBlueprint
from app.schemas.load import LoadSchema

blp = ApiBlueprint(
    "load",
    __name__,
    url_prefix="/api/load",
    description="Burns some CPU so the load test makes Kubernetes add more pods",
)


@blp.route("")
class Load(MethodView):
    """GET /api/load"""

    @blp.response(200, LoadSchema)
    def get(self):
        """Do some pointless maths and say which pod did it."""
        total = sum(i * i for i in range(500_000))
        return {"total": total, "pod": socket.gethostname()}
