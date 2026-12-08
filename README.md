# Buddy Finder

**Find your people before the event starts.**

Buddy Finder puts students who have a ticket for the same Students' Union event into small groups of 3–4 with shared interests, and gives each group a meeting point. No phone numbers or emails are shared.

**Live:** https://buddy-finder.duckdns.org · **API docs:** https://buddy-finder.duckdns.org/api/docs

Group mini project for **ECS781P Cloud Computing**, Queen Mary University of London (2026/27).

> Student prototype designed for Queen Mary Students' Union. Not an official QMSU product.

## How it works

1. Staff create an event. The app finds its location on a map and shows the weather forecast for that hour.
2. A student gets a ticket. Native, the SU ticketing platform, is simulated with a webhook.
3. The student picks their interests and taps **Find my group**.
4. The app puts them in the open group with the most shared interests. A group is ready at 3 people and full at 4.
5. The student sees their group (first names only) and the meeting point in **My groups**. They can leave at any time.
6. Staff see live numbers on their dashboard: tickets, opt-ins and groups.

## Architecture

![Architecture: a load balancer sends website traffic to a React app and /api traffic to Flask pods on Google Kubernetes Engine, which use PostgreSQL on Neon and external APIs for weather and maps](docs/images/architecture.png)

- **Website:** React (Vite, TypeScript), served by nginx.
- **API:** Flask with flask-smorest and SQLAlchemy, run by gunicorn. It is stateless (JWT login), so Kubernetes can run more pods under load.
- **Database:** PostgreSQL on Neon, with separate roles for the app, migrations and read-only staff stats.
- **External APIs:** Nominatim (map location) and Open-Meteo (weather). Both are free and need no key.
- **Cloud:** GKE Autopilot built with Terraform, deployed with Helm, HTTPS with a static IP and a managed certificate.
- **CI/CD:** GitHub Actions runs the tests on every pull request and deploys every merge to `main`.

More detail: [`docs/architecture.md`](docs/architecture.md), [`docs/api.md`](docs/api.md), [`docs/database.md`](docs/database.md).

## Project status

- [x] Accounts, login and roles (student and staff)
- [x] Events, simulated Native tickets and group matching
- [x] Map location and weather forecast
- [x] React website for students and staff
- [x] Deployed on Google Kubernetes Engine with HTTPS and CI/CD
- [ ] Autoscaling and load test

## Run it locally

Needs Git, Python 3.13 and Node 20+.

```bash
git clone https://github.com/LizethPatino/buddy-finder.git
cd buddy-finder
cp .env.example .env              # fill in the values; see docs/database.md
```

**API**, on port 5050. On a Mac, AirPlay uses port 5000.

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
flask --app app:create_app run --port 5050 --debug
```

**Website**, in another terminal:

```bash
cd frontend
cp .env.example .env              # API_PROXY_TARGET=http://127.0.0.1:5050
npm ci
npm run dev
```

Website at http://localhost:5173, API docs at http://localhost:5050/api/docs.

**Tests:** `cd backend && pytest` and `cd frontend && npm test`.

## Team

| Name | What they built |
| --- | --- |
| Anggy | **Team lead and backend.** API structure and docs, health check, login and roles, map and weather, interest matching and leaving a group, connecting matching to the website and the event page design. Repository guides. |
| Atul | **Database and more.** Schema, migrations and database roles, events API, Native ticket webhook and ticket status, staff stats on the read-only role, staff sign-in and dashboard, page animations. |
| Apoorv | **Frontend.** React app, responsive layout and navigation, login and register screens, shared API client with tests, student and staff screens, matching polish and staff stats on screen. |
| Ahsan | **Infrastructure and project management.** Terraform, network and image registry, Docker images, Helm chart, GKE Autopilot, static IP, ingress and HTTPS, CI/CD pipeline. ClickUp board. |

How we work: [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

- Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).
- Map locations © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, found with [Nominatim](https://nominatim.org/).

## Licence

[MIT](LICENSE). Copyright (c) 2026 the Buddy Finder team.
