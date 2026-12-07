# Backend image: Flask app run by gunicorn on port 8080
FROM python:3.13-slim

WORKDIR /srv

# Install libraries first, so Docker can reuse this step when only code changes
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY migrations ./migrations

# Run as a normal user, not root
RUN useradd --uid 1000 appuser
USER 1000

EXPOSE 8080
CMD ["gunicorn", "--bind", "0.0.0.0:8080", "--workers", "2", "app:create_app()"]
