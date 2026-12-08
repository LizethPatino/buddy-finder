# Buddy Finder — Frontend

Responsive web interface for Buddy Finder, developed as part of the ECS781P Cloud Computing group project at Queen Mary University of London.

## Technology Stack

- React
- TypeScript
- Vite
- CSS (Flexbox, with CSS Grid planned)
- ESLint

## Local Development

### Prerequisites

- Node.js
- npm

### Getting Started

From the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173 in your browser.

## Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and generate the production build |
| `npm run lint` | Run ESLint checks |
| `npm run preview` | Preview the production build |

## Project Structure

- `src/components/` — Reusable UI components.
- `src/data/` — Temporary mock data for frontend development.
- `src/types/` — TypeScript data models.
- `src/App.tsx` — Root application component.
- `src/App.css` — Component and layout styling.
- `src/index.css` — Global styles and design tokens.
- `src/main.tsx` — React application entry point.

## Current Implementation

- Reusable navigation bar.
- Reusable event cards.
- Dynamic event rendering.
- Event search and filtering.
- Global design tokens.
- Flexbox-based adaptive layouts.

## Planned Features

- Responsive desktop and mobile layouts.
- Authentication screens.
- Student and staff dashboards.
- Interest selection and buddy group management.
- Flask REST API integration.

## API integration

The frontend communicates with the Buddy Finder Flask REST API through a reusable TypeScript HTTP client.

- `src/api/apiClient.ts` centralises HTTP requests, JSON serialisation, Bearer authentication headers and error handling.
- `src/api/healthApi.ts` provides the initial health-check service.
- The planned API contract is documented in [`docs/api.md`](../docs/api.md).

### Local backend configuration

The Vite development server forwards requests beginning with `/api` to the Flask backend.

The default backend address is `http://127.0.0.1:5000`.

To customise this address, copy `.env.example` to `.env` and update `API_PROXY_TARGET`.

The production frontend uses relative `/api` URLs, which are routed to Flask by the HTTPS load balancer.

Never commit real `.env` files, database credentials or backend API secrets.

## Automated testing

The frontend API client uses Node.js built-in unit testing with mocked Fetch responses.

```bash
npm test
npm run build
npm run lint
```

The unit tests cover successful JSON requests, authorization headers, structured API errors, HTTP 204 responses, invalid responses, network failures and request cancellation.

These tests do not require a running Flask backend or PostgreSQL database.

## Current API integration status

The shared API client and local development proxy are implemented. Individual application screens will be connected to live backend endpoints as they become available.

Mock data and demonstration workflows are temporary and will be replaced during subsequent integration work.

## Development Notes

The frontend currently uses mock event data. Authentication, navigation and group matching are not yet connected to the backend.

The production build is generated in `dist/`. Generated files, installed dependencies and environment secrets must not be committed to the repository.


## Implemented functionality

### Student workflow
- Account registration and login through the REST API.
- JWT-based session management and session restoration.
- Protected student routes and logout.
- Paginated upcoming events and individual event details.
- Meeting points, cached weather and event venue information.
- External OpenStreetMap and event ticket links.
- Current account information on the profile page.
- Interest selection interface prepared for matching integration.

### Staff workflow
- Role-based staff access.
- Paginated event management dashboard.
- Create, update and delete events through the REST API.
- Event form validation and deletion confirmation.
- Staff profile and logout.

### Authentication
Authentication uses the backend-issued JWT access token.
The token is stored in sessionStorage and validated through
the current-user endpoint when restoring a session.

Passwords are not persisted by the frontend.
Backend authorization remains responsible for enforcing roles
and protecting administrative operations.

## Frontend validation

Run the following commands from the frontend directory:

    npm ci
    npm test
    npm run build
    npm run lint

The frontend currently has 31 automated tests covering the
shared HTTP client, event retrieval, authentication, session
expiry and staff event CRUD requests.

Student and staff browser workflows have also been tested
against a temporary local HTTP fixture implementing the
confirmed backend API contracts.

## Pending integrations

The following features depend on remaining backend services
or deployment configuration:

- Ticket ownership verification.
- Available interests retrieval.
- Matching opt-in, editing and withdrawal.
- Buddy group retrieval and membership.
- Staff statistics.
- Population of external weather and location data.
- Production end-to-end integration testing.

Unavailable functionality is explicitly identified in the UI.
The frontend does not fabricate ticket ownership, group
assignments or administrative statistics.

Production API requests use relative /api URLs and require
same-origin routing to the Flask backend.

## Known development dependency issue

The latest npm audit reports one low-severity minimatch
vulnerability (GHSA-3924-r96c-gp9w) in the development
dependency tree. The production dependency audit reports
zero vulnerabilities.



Refer to the root README, CONTRIBUTING.md and docs/api.md for project-wide architecture, contribution guidelines and API contracts.