# Matcha

A dating application built with Vue, NestJS and PostgreSQL. It combines profiles, search, recommendations, mutual matches and real-time messaging, with PostgreSQL row-level security used to centralise access checks.

## My role

Led development and built the Vue frontend. Contributed to the backend's RLS-based access control and developed configurable automated scenarios for functional checks, stress testing and feature demonstrations.

![Matcha request, access-control and message-flow schematic](docs/images/overview.svg)

*Illustrative placeholder showing requests and live message updates.*

## Features

- Profiles with pictures, interests, preferences and location.
- Search and sorting by criteria including age, distance, interests and fame.
- Profile views, likes, mutual matches, blocking and reporting.
- Chat, notifications, conversation summaries and connection status.
- Account verification and password reset through email.

## Architecture

| Component | Role |
| --- | --- |
| `frontend/` | Vue 3, Vuetify and Vite interface |
| `backend/` | NestJS HTTP API and Socket.IO gateway |
| `db-init/` | PostgreSQL schema, policies, functions and notification triggers |
| `shared/` | Shared types |
| `backend/tests/` | API and WebSocket tests |

[`DbContext`](backend/src/db/db-context.ts) runs queries inside a transaction and sets `rls.authId` from the authenticated request. PostgreSQL policies use that identity to filter user visibility and restrict operations on protected tables.

The policies express rules such as access to a user's own profile and the effect of blocking on visibility. Keeping these checks close to the data reduces repeated filtering logic in application code. See [`db-init/02-users.sql`](db-init/02-users.sql), [`03-blocked.sql`](db-init/03-blocked.sql) and [`08-messages.sql`](db-init/08-messages.sql).

For real-time updates, PostgreSQL emits `new_message` notifications. A backend listener passes them to the Socket.IO gateway, which checks access before delivering the message to a connected user.

## Run locally

Requirements: Docker with Compose, Bash and OpenSSL. The containers use Node 22 and PostgreSQL 17. Host Node installation is not needed for this route.

Generate the local configuration from the repository root:

```bash
bash make.sh genenv
```

This creates `.env` and `db-init/01-init-databases-users.sql`. Review the generated database, JWT and pgAdmin values. Set `GMAIL_EMAIL` and `GOOGLE_APP_PASSWORD` for email verification and reset flows, and check `APP_URL` and `VITE_API_URL` against your local addresses. Keep local credentials out of version control.

Start the services:

```bash
docker compose up -d --build
```

| Service | Local address |
| --- | --- |
| Frontend | `http://localhost:5173` |
| Backend API | `http://localhost:3000/api` |
| pgAdmin | `http://localhost:5050` |

For pgAdmin, use the generated `PGADMIN_EMAIL` and `PGADMIN_PASSWORD`. The database hostname inside the Compose network is `postgres`; connection details are described in [`BACKEND_NOTES.md`](BACKEND_NOTES.md).

Use `docker compose down` for routine shutdown. The database and pgAdmin data are stored in named volumes.

## Tests and demonstrations

[`backend/tests/`](backend/tests/) covers profile operations, filtering, recommendations, blocking, relationships, chat and notifications. The backend's `npm test` command runs Jest in watch mode.

The repository helpers operate on local development data:

| Command | Effect |
| --- | --- |
| `bash make.sh seed` | Adds generated profiles using `backend/seed.mjs` |
| `bash make.sh bot "<existing-user-email>"` | Starts simulated interactions around an existing target user |
| `bash make.sh test` | Clears authentication records and runs the backend tests |

Use a disposable database for testing. The bot's action probabilities and delays are configured in [`backend/splendidBot.mjs`](backend/splendidBot.mjs), allowing the same interactions to demonstrate application features or exercise repeated activity.

## Socket events

| Direction | Event | Purpose |
| --- | --- | --- |
| Client → server | `notifications` | Request the user's notifications |
| Client → server | `conversations` | Request conversation summaries |
| Server → client | `new_message` | Push a newly available message or notification |

Chat requests also use the HTTP API. The current event definitions are in [`events.gateway.ts`](backend/src/events/events.gateway.ts).

## Development notes

Schema initialisation scripts apply when PostgreSQL creates a new data directory; editing them does not migrate an existing volume. Review changes against a disposable database first.

`make.sh clean` removes all Docker containers on the host. It is not a routine project shutdown command.

