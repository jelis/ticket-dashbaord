# SupportDesk — support ticket platform

Full-stack ticket dashboard: Next.js 15 (App Router) + Tailwind v4 + shadcn/ui, Drizzle ORM + PostgreSQL 16 (pg_trgm), TanStack Query v5, Vitest. See [ARCHITECTURE.md](ARCHITECTURE.md) for design decisions.

## Quick start (Docker, one command)

```bash
cp .env.example .env   # working defaults for local use
docker compose up
```

This starts PostgreSQL 16 (with a health check), applies Drizzle migrations, seeds demo data (3 agents, 10 tickets, comments, tags — skipped if data already exists), and serves the app at **<http://localhost:3000>** with live reload in the `web` container.

## Local development

```bash
cp .env.example .env
pnpm install
docker compose up -d postgres   # just the database
pnpm db:migrate                 # apply migrations (creates pg_trgm + trigram index)
pnpm db:seed                    # demo data (add --force to reseed)
pnpm dev                        # http://localhost:3000
```

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Dev server (Turbopack) |
| `pnpm build` / `pnpm start` | Production build / serve |
| `pnpm test` | Run Vitest suite once (`pnpm test:watch` to watch) |
| `pnpm lint` | ESLint |
| `pnpm db:generate` | Generate migration from schema changes |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Seed demo data (`--force` wipes and reseeds) |
| `pnpm db:studio` | Drizzle Studio |

## API

All endpoints validate input with Zod and return structured errors: `{ "error": "message", "details"?: ... }`.

| Method | Path | Notes |
| --- | --- | --- |
| GET/POST | `/api/agents` | List / create agents |
| GET/PUT/DELETE | `/api/agents/[id]` | Delete returns 409 if agent requested tickets |
| GET/POST | `/api/tickets` | `?status=&priority=` filters; create validates requester/assignee exist |
| GET/PUT/DELETE | `/api/tickets/[id]` | PUT cannot change status (strict schema) |
| PATCH | `/api/tickets/[id]/status` | Enforces lifecycle + "resolved needs a comment" |
| GET/POST | `/api/tickets/[id]/comments` | Comments with optional agent author |
| GET | `/api/tickets/[id]/related?n=3` | pg_trgm similarity (0.6) + tag overlap (0.4) |

**Business rules** (HTTP 400 with a clear message on violation):

1. Status lifecycle is strictly linear: `open → in_progress → resolved → closed`.
2. A ticket needs at least one comment before it can be `resolved`.
3. Tickets can only be assigned to agents that exist.

## Pages

- `/tickets` — filterable list (status, priority), create button
- `/tickets/new` — create form with inline validation
- `/tickets/[id]` — detail: valid-next-status buttons, assignee dropdown, comments, related tickets sidebar
- `/agents` — agent list + create form

## Project structure

```text
src/
  app/api/          REST route handlers (thin: validate → service → respond)
  app/(dashboard)/  tickets & agents pages (client components + TanStack Query)
  db/               Drizzle schema, connection, seed script
  lib/validations/  Zod schemas (shared client/server)
  lib/services/     business logic: status lifecycle, related-ticket scoring, queries
  components/       shared UI (badges, forms) + shadcn/ui primitives
drizzle/            generated SQL migrations (incl. pg_trgm extension + GIN index)
```
