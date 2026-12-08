# API

> **Planned API.** These endpoints are being built now; this is the contract we build against.

All endpoints live under `/api` and take and return JSON. When the app is running, the interactive documentation (Swagger) is at `/api/docs`.

**Authentication:** protected endpoints need the header `Authorization: Bearer <token>`. You get the token from `POST /api/auth/login`. It expires after 1 hour.

- `401 Unauthorized` — no token, or the token is invalid or expired
- `403 Forbidden` — the token is valid, but your role or ownership doesn't allow this

> This is our contract. If you need to change a path, a field or a response code, update this file in the same pull request and tell the team.

## Endpoints

| Method and path | Who | Success | Errors |
| --- | --- | --- | --- |
| `GET /api/health` | Public | 200, includes the pod name | — |
| `POST /api/auth/register` | Public | 201 user | 400 invalid · 409 email taken |
| `POST /api/auth/login` | Public | 200 token + user | 400 · 401 wrong credentials · 429 too many attempts |
| `GET /api/me` | Logged in | 200 | 401 |
| `GET /api/interests` | Public | 200 fixed list | — |
| `GET /api/events?from=&to=&page=&per_page=` | Public | 200 page of events | 400 bad filter |
| `GET /api/events/{id}` | Public | 200 event with weather | 404 |
| `POST /api/events` | Staff | 201 event | 400 · 401 · 403 |
| `PUT /api/events/{id}` | Staff | 200 | 400 · 401 · 403 · 404 |
| `DELETE /api/events/{id}` | Staff | 204 | 401 · 403 · 404 |
| `POST /api/webhooks/native/ticket-claimed` | Native (shared secret header) | 201 ticket | 401 bad secret · 404 unknown user or event · 409 already claimed |
| `GET /api/me/tickets` | Logged in | 200 | 401 |
| `POST /api/events/{id}/optin` | Ticket holder | 201 opt-in + group | 400 bad interests · 401 · 403 no ticket · 404 · 409 already in |
| `PATCH /api/events/{id}/optin` | Opted-in student | 200 | 400 · 401 · 404 |
| `DELETE /api/events/{id}/optin` | Opted-in student | 204 (leaves the group) | 401 · 404 |
| `GET /api/me/groups` | Logged in | 200 | 401 |
| `GET /api/groups/{id}` | Group member | 200 members + meeting point | 401 · 403 not a member · 404 |
| `PATCH /api/groups/{id}/membership` | Group member | 200 accepted or declined | 400 · 401 · 403 · 404 |
| `GET /api/admin/stats` | Staff | 200 totals and per-event counts | 401 · 403 |
| `GET /api/admin/users` | Staff | 200 | 401 · 403 |
| `DELETE /api/admin/users/{id}` | Staff | 204 | 401 · 403 · 404 |

Each event also returns `looking_count` (students still looking for a group) and `native_url` (where to get a ticket).

### Events (built)

An event looks like this. `latitude`, `longitude` and `weather` stay `null` until the maps and weather integrations fill them:

```json
{
  "id": 1,
  "title": "Winter Social",
  "venue": "Students' Union",
  "starts_at": "2026-12-04T19:00:00+00:00",
  "meeting_point": "Hub entrance, 20 min before",
  "native_url": "https://www.qmsu.org/ents/event/123",
  "latitude": null,
  "longitude": null,
  "weather": null,
  "weather_updated_at": null,
  "looking_count": 0
}
```

- **Times** are ISO 8601. `starts_at` must include a timezone (`Z` or `+00:00`) because 19:00 alone is ambiguous between GMT and BST. Responses are always in UTC.
- **`POST` and `PUT`** take `title`, `venue` and `starts_at` (all required), plus `meeting_point` and `native_url` (optional). `PUT` replaces the whole event, so leaving out an optional field clears it. Unknown fields are a 400. `POST` returns a `Location` header pointing to the new event.
- **`GET /api/events`** returns `{ "items": [...], "page": 1, "per_page": 20, "total": 42 }`, soonest first. `from` and `to` are ISO dates or times, read as UTC if they have no timezone; use `Z` in URLs, because a `+` turns into a space. `per_page` is 1 to 100 (default 20). An empty page past the end is a 200 with no items.
- **Staff only** means the token's `role` claim is `staff`. Whoever builds login must issue tokens with `create_access_token(identity=str(user.id), additional_claims={"role": user.role})`.

### Admin stats (built)

`GET /api/admin/stats` (staff only) reads the `event_stats` view as the read-only `bf_analytics` role. Events are soonest first; `totals` adds up the per-event counts:

```json
{
  "totals": { "events": 5, "tickets": 410, "optins": 97, "looking": 12, "groups": 23 },
  "events": [
    { "event_id": 1, "title": "Winter Social", "starts_at": "2026-12-09T19:00:00+00:00",
      "ticket_count": 120, "optin_count": 34, "looking_count": 6, "group_count": 8 }
  ]
}
```

### Tickets (built)

A student needs a ticket to opt in to an event. Tickets come from Native, the Students' Union ticket site: when a student claims one, Native calls our webhook with a shared secret. Native isn't really connected, so for the demo we play Native ourselves:

```bash
curl -X POST http://localhost:5050/api/webhooks/native/ticket-claimed \
  -H "X-Native-Secret: $NATIVE_WEBHOOK_SECRET" -H "Content-Type: application/json" \
  -d '{"email": "sara@qmul.ac.uk", "event_id": 1}'
```

- The email must belong to a Buddy Finder account (any case). Answers: 201 ticket, 401 missing or wrong secret, 404 unknown student or event, 409 already claimed.
- The secret is `NATIVE_WEBHOOK_SECRET` (in `.env` locally, a GitHub secret in CI). If it isn't set, the webhook answers 401 to everyone.
- `GET /api/me/tickets` returns the logged-in user's tickets, soonest event first:

```json
[{ "id": 41, "claimed_at": "2026-12-08T16:05:00+00:00",
   "event": { "id": 1, "title": "Winter Social", "venue": "Students' Union, Mile End", "starts_at": "2026-12-09T19:00:00+00:00" } }]
```

## Error format

Every error, from every endpoint, has the same shape:

```json
{ "error": "no_ticket", "message": "You need a ticket for this event to join Buddy Finder." }
```

## Example: opting in

```http
POST /api/events/12/optin
Authorization: Bearer <token>
Content-Type: application/json

{ "interests": ["music", "first_year"] }
```

```json
201 Created
{
  "optin_id": 87,
  "event_id": 12,
  "interests": ["music", "first_year"],
  "group": {
    "id": 31,
    "size": 3,
    "meeting_point": "Hub entrance, 20 min before",
    "members": [
      { "first_name": "Sara", "avatar_url": "https://api.dicebear.com/...", "interests": ["music", "sport"] }
    ]
  }
}
```
