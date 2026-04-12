# LexSync

Offline-first, clause-level contract negotiation — think "Git for Lawyers".

LexSync lets multiple parties negotiate a contract clause-by-clause with:
- Offline-first editing (IndexedDB-first writes)
- Branching per party + merge requests
- Conflict detection/resolution (no silent overwrites)
- Audit trail + export
- Optional AI assistance (Gemini) for semantic diffs, conflict suggestions, and obligation extraction

## Repo layout

- `backend/` — Express + Prisma API
- `frontend/` — React + Vite web app
- `setup.md` — Local development setup (Windows + macOS)
- `DEPLOYMENT.md` — Vercel (frontend) + Render (backend) deployment

## Quick start

Follow the step-by-step guide in setup.md.

- Backend runs at: `http://localhost:3000`
- Frontend runs at: `http://localhost:5173`

## Built-in templates vs dummy data

LexSync includes built-in templates in code (no DB seeding required to see templates in the UI):
- Backend template library is in `backend/src/lib/templates/*`
- API returns built-ins from `GET /api/v1/templates`

If you want a full demo contract (with many clauses) in your local DB to click around immediately, use the seed script below.

### Seed a demo contract (recommended for local dev)

1) Start Postgres + run migrations (see setup.md).
2) Create a user account in the UI (Register page).
3) Run:

```bash
cd backend
# pick an existing user email from your local DB
SEED_USER_EMAIL="you@example.com" npm run seed:demo
```

Optional:

```bash
# choose a specific built-in template
SEED_USER_EMAIL="you@example.com" SEED_TEMPLATE_TITLE="Mutual Non-Disclosure Agreement (NDA)" npm run seed:demo
```

The script prints the created `contractId`.

## Tech stack

Frontend
- React + TypeScript + Vite
- Zustand + React Query
- TipTap editor
- Dexie (IndexedDB)

Backend
- Node.js + Express + TypeScript
- Prisma + PostgreSQL
- BullMQ + Redis (background jobs)

## Common scripts

Backend
- `npm run dev` — start API in watch mode
- `npm run build` — Prisma generate + TypeScript build
- `npm start` — start compiled API (`dist/`)
- `npm run seed:demo` — seed a demo contract from built-in templates

Frontend
- `npm run dev` — start Vite dev server
- `npm run build` — TypeScript + Vite build

## Notes

- Auth uses access + refresh tokens (refresh via httpOnly cookie).
- Offline queue flush happens automatically when connectivity returns.
