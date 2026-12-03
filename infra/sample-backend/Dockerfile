# Flask API image, served by gunicorn
FROM python:3.13-slim

WORKDIR /srv

# requirements first so docker can cache the install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

# do not run as root
RUN useradd --uid 1000 appuser
USER 1000

EXPOSE 8080
CMD ["gunicorn", "--bind", "0.0.0.0:8080", "--workers", "2", "app:create_app()"]
