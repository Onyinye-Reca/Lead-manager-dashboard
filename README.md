# Lead Manager

A small full-stack lead tracker: an Express + MongoDB REST API and a Next.js frontend for adding
and viewing leads.

![Lead Manager UI](docs/screenshot.png)

## Stack

| Layer    | Choice                                              |
| -------- | --------------------------------------------------- |
| Backend  | Node.js, Express 4, Mongoose 8                       |
| Database | MongoDB                                              |
| Frontend | Next.js 15 (App Router), React 19, TypeScript        |
| Tests    | `node:test` + Supertest (10 API tests)               |

## Requirements

- Node.js 18.18 or newer
- MongoDB running locally, or a MongoDB Atlas connection string

## Run it locally

```bash
git clone https://github.com/Onyinye-Reca/Lead-manager-dashboard.git
cd Lead-manager-dashboard

# 1. Install dependencies for the root, backend and frontend
npm run install:all

# 2. Create the env files from the checked-in examples
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

# 3. Start MongoDB if it isn't already running
#    macOS (Homebrew): brew services start mongodb-community
#    Docker:           docker run -d -p 27017:27017 --name mongo mongo:7

# 4. Start the API and the frontend together
npm run dev
```

- Frontend → http://localhost:3000
- API → http://localhost:4000

To run them in separate terminals instead:

```bash
npm run dev:backend    # http://localhost:4000
npm run dev:frontend   # http://localhost:3000
```

### Environment variables

`backend/.env`

| Variable            | Default                                     | Purpose                                              |
| ------------------- | ------------------------------------------- | ---------------------------------------------------- |
| `PORT`              | `4000`                                      | Port the API listens on                              |
| `MONGODB_URI`       | `mongodb://127.0.0.1:27017/lead_manager`    | Database connection string                           |
| `CORS_ORIGIN`       | `http://localhost:3000`                     | Comma-separated allowed origins; unset means any     |
| `MONGODB_URI_TEST`  | `mongodb://127.0.0.1:27017/lead_manager_test` | Database used by `npm test` (wiped between runs)   |

`frontend/.env.local`

| Variable  | Default                 | Purpose                  |
| --------- | ----------------------- | ------------------------ |
| `API_URL` | `http://localhost:4000` | Base URL of the Express API |

`API_URL` is read only on the Next.js server, so it is never exposed to the browser.

## Tests

```bash
npm test
```

Runs 10 Supertest integration tests against a separate `lead_manager_test` database, covering
lead creation, the status default, validation failures, duplicate emails, and list ordering.

## API

Base URL: `http://localhost:4000`

### `GET /leads`

Returns all leads, newest first.

```bash
curl http://localhost:4000/leads
```

```json
{
  "data": [
    {
      "name": "Ada Lovelace",
      "email": "ada@example.com",
      "status": "Engaged",
      "createdAt": "2026-07-27T11:07:18.729Z",
      "updatedAt": "2026-07-27T11:07:18.729Z",
      "id": "6a673be6bbc8c08063e1628d"
    }
  ]
}
```

### `POST /leads`

Creates a lead. `name` and `email` are required; `status` defaults to `"New"`.

```bash
curl -X POST http://localhost:4000/leads \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ada Lovelace","email":"ada@example.com","status":"Engaged"}'
```

`201 Created` returns the new lead in the same shape as above.

### Other endpoints

| Endpoint          | Purpose                                                        |
| ----------------- | -------------------------------------------------------------- |
| `GET /health`     | Liveness check; `503` when the database is disconnected         |
| `GET /leads/statuses` | The status enum, so the UI never hardcodes a stale list      |

### Error responses

| Status | When                                    | Body                                                                            |
| ------ | --------------------------------------- | ------------------------------------------------------------------------------- |
| `400`  | Missing/invalid field, or invalid status | `{"error":"Validation failed","details":{"name":"Name is required"}}`            |
| `409`  | Email already exists                    | `{"error":"A lead with this email already exists","details":{"email":"..."}}`    |
| `404`  | Unknown route                           | `{"error":"Route not found: GET /nope"}`                                        |
| `500`  | Unexpected server error                 | `{"error":"Internal server error"}`                                             |

## Data model

| Field       | Type     | Rules                                                                     |
| ----------- | -------- | ------------------------------------------------------------------------- |
| `name`      | String   | Required, trimmed, max 120 chars                                          |
| `email`     | String   | Required, unique, lowercased, format-validated                            |
| `status`    | Enum     | `New` · `Engaged` · `Proposal Sent` · `Closed-Won` · `Closed-Lost` (default `New`) |
| `createdAt` | Date     | Set automatically                                                         |
| `updatedAt` | Date     | Set automatically                                                         |

Uniqueness is enforced by a MongoDB unique index, not just an application check, and emails are
lowercased before saving so `Ada@example.com` and `ada@example.com` cannot both be stored.

## How the frontend talks to the API

The browser never calls Express directly:

- `app/page.tsx` is a server component that fetches `GET /leads` on each request.
- The form submits to a **server action** (`app/actions.ts`), which calls `POST /leads` and then
  `revalidatePath('/')` so the list re-renders with the new lead.

Because both hops happen server-side, there is no CORS configuration to get wrong in the browser,
and the API base URL stays out of the client bundle. The API still sends CORS headers so it can be
called directly from other clients.

The UI covers the states that matter: an empty state before the first lead, per-field validation
errors, a duplicate-email error surfaced from the API, a pending state on the submit button, and a
clear message when the API is unreachable.

## Project structure

```
├── backend/
│   ├── src/
│   │   ├── app.js                     # Express app: middleware, routes, health check
│   │   ├── server.js                  # Connects to Mongo, listens, graceful shutdown
│   │   ├── config/db.js               # Mongoose connection helpers
│   │   ├── models/Lead.js             # Schema, status enum, unique email index
│   │   ├── controllers/leads.controller.js
│   │   ├── routes/leads.routes.js
│   │   └── middleware/errorHandler.js # Maps Mongoose errors to HTTP responses
│   └── tests/leads.test.js
└── frontend/
    ├── app/
    │   ├── page.tsx                   # Server component; fetches and renders leads
    │   ├── actions.ts                 # "use server" action for creating a lead
    │   ├── globals.css
    │   └── components/
    │       ├── LeadForm.tsx           # Client component (useActionState)
    │       └── LeadTable.tsx
    └── lib/
        ├── api.ts                     # Typed API client
        ├── form-state.ts
        └── types.ts                   # Lead type + status enum
```

## Deployment

**Backend (Render / Railway / Heroku)**

1. Point the service at the `backend/` directory.
2. Build command `npm install`, start command `npm start`.
3. Set `MONGODB_URI` to a MongoDB Atlas connection string, and `CORS_ORIGIN` to your frontend URL.
   `PORT` is provided by the platform and picked up automatically.

**Frontend (Vercel)**

1. Set the project root to `frontend/`.
2. Add the environment variable `API_URL` pointing at the deployed API, e.g.
   `https://lead-manager-api.onrender.com`.
3. Deploy — the default `npm run build` / `next start` settings work as-is.

Deploy the backend first so the API URL exists when the frontend builds.

### Cold starts

Free hosting tiers suspend a service after about 15 minutes idle and take up to ~50s to boot it
again. Two things stop that from surfacing as an error:

- `lib/api.ts` retries for up to 45s with exponential backoff whenever the connection is refused
  or the platform returns `502`/`503`/`504`, so a waking backend loads slowly instead of failing.
  Real API responses, including validation errors, are never retried.
- `.github/workflows/keep-api-warm.yml` pings `/health` every 10 minutes to keep the instance
  awake. Enable it by adding a repository variable `API_URL` under
  **Settings → Secrets and variables → Actions → Variables**, set to the deployed API URL.

Choosing a host without idle suspension (Railway) removes the problem at the source.
