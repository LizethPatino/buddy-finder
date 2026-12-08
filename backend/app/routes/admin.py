"""Admin endpoints for Students' Union staff."""
from flask.views import MethodView
from sqlalchemy import text

from app.auth import role_required
from app.extensions import db
from app.routes.blueprint import ApiBlueprint
from app.schemas.admin import StatsSchema

blp = ApiBlueprint(
    "admin",
    __name__,
    url_prefix="/api/admin",
    description="Staff stats, read through a read-only database role",
)

STATS_QUERY = text("SELECT * FROM event_stats ORDER BY starts_at, event_id")


@blp.route("/stats")
class Stats(MethodView):
    """Numbers for the staff dashboard."""

    @role_required("staff")
    @blp.login_required_docs()
    @blp.response(200, StatsSchema)
    def get(self):
        """Totals and per-event counts of tickets, opt-ins, students still looking and groups (staff only)."""
        # Read as bf_analytics, which can see only this view. Falls back to bf_app if it isn't set.
        engine = db.engines.get("analytics", db.engine)
        with engine.connect() as conn:
            rows = [dict(row) for row in conn.execute(STATS_QUERY).mappings()]
        totals = {
            "events": len(rows),
            "tickets": sum(r["ticket_count"] for r in rows),
            "optins": sum(r["optin_count"] for r in rows),
            "looking": sum(r["looking_count"] for r in rows),
            "groups": sum(r["group_count"] for r in rows),
        }
        return {"totals": totals, "events": rows}
