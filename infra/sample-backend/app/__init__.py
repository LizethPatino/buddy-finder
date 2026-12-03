"""Small Flask API used to test the infra until the real backend is ready."""
import socket

from flask import Flask


def create_app():
    """Build the Flask app, same entry point as the real backend."""
    app = Flask(__name__)

    @app.get("/api/health")
    def health():
        """Health check, the pod name shows which replica answered."""
        return {"status": "ok", "pod": socket.gethostname()}

    @app.get("/api/load")
    def load():
        """Use some CPU so we can test autoscaling."""
        total = sum(i * i for i in range(500_000))
        return {"total": total, "pod": socket.gethostname()}

    return app
