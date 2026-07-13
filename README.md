# SupportDesk — support ticket platform

Full-stack ticket dashboard: Next.js 15 (App Router) + Tailwind v4 + shadcn/ui, Drizzle ORM + PostgreSQL 16, TanStack Query v5, Vitest, Storybook. See [ARCHITECTURE.md](ARCHITECTURE.md) for design decisions.

**Live demo**: <https://support-desk-omega.vercel.app/tickets>

Deutsche Kurzfassung (Architektur & Schnellstart): [README.de.md](README.de.md)

## Quick start (Docker, one command)

```bash
cp .env.example .env   # working defaults for local use
docker compose up
```

This starts PostgreSQL 16 (with a health check), applies Drizzle migrations, seeds the fixture data (2 tenants, 14 agents, 100 tickets, comments, tags — the seed now wipes previous rows before loading), and serves the app at **<http://localhost:3000>** with live reload in the `web` container.

## Local development

```bash
cp .env.example .env
pnpm install
pnpm exec playwright install chromium   # one-time browser download for e2e tests
docker compose up -d postgres   # just the database
pnpm db:migrate                 # apply migrations (creates pg_trgm + trigram index)
pnpm db:seed                    # fixture data (wipes and reseeds)
pnpm dev                        # http://localhost:3000
```

## Scripts

| Command                                  | Description                                        |
| ---------------------------------------- | -------------------------------------------------- |
| `pnpm dev`                               | Dev server                                         |
| `pnpm build` / `pnpm start`              | Production build / serve                           |
| `pnpm test`                              | Run Vitest suite once (`pnpm test:watch` to watch) |
| `pnpm test:e2e` / `pnpm test:e2e:headed` | Playwright smoke tests for the app                 |
| `pnpm storybook`                         | Component catalog at <http://localhost:6006>       |
| `pnpm build-storybook`                   | Static Storybook build                             |
| `pnpm lint`                              | ESLint                                             |
| `pnpm db:generate`                       | Generate migration from schema changes             |
| `pnpm db:migrate`                        | Apply migrations                                   |
| `pnpm db:seed`                           | Seed fixture data (always wipes and reseeds)       |
| `pnpm db:studio`                         | Drizzle Studio                                     |

## Authentication & roles

Sign-in is demo-grade by design: `/login` lists every seeded account and sets an HMAC-signed `httpOnly` session cookie — no passwords, so each role can be exercised in one click. Three roles exist (`role` column on `agents`):

Set `SESSION_SECRET` in production if you want deployment-specific session signing. When it is omitted, the app falls back to the checked-in demo secret so preview and Vercel deployments still boot.

| Role            | Tenant                | Can do                                                                                                                          |
| --------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Super Admin** | none (platform-level) | Everything, in any tenant; only role that sees the organization switcher                                                        |
| **Admin**       | own tenant            | Everything inside their tenant: create/edit/delete tickets and agents, analytics                                                |
| **Agent**       | own tenant            | View tickets, move them through the status flow, comment; sees only their own data on `/profile` — no Agents or Analytics pages |

The seed makes the first agent of each tenant its admin and adds one tenant-less super admin (`Sam Rivera`). Enforcement is server-side in every route handler (`requireAuth` in `src/lib/services/auth.ts`): admins/agents have their tenant forced from the session (a forged `x-tenant-id` header is ignored), management endpoints return 403 for the agent role, and comment authorship always comes from the session. UI gating (hidden nav items, redirects) is convenience on top.

## API

All endpoints validate input with Zod and return structured errors: `{ "error": "message", "details"?: ... }`. Everything except `/api/auth/login` and `/api/auth/users` requires a session (401 otherwise).

**Multi-tenancy**: super admins pick their tenant via the `x-tenant-id` header (sent by the app's API client) or the `tenant_id` cookie (set by the sidebar's organization switcher); admins and agents are always locked to their own tenant. All data (tickets, agents, comments) is isolated per tenant. See [ARCHITECTURE.md](ARCHITECTURE.md#multi-tenancy) for the end-to-end flow.

| Method         | Path                                   | Notes                                                                                                                                                                                                                           |
| -------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET            | `/api/auth/users`                      | Accounts for the demo login screen (unauthenticated by design)                                                                                                                                                                  |
| POST           | `/api/auth/login` / `/api/auth/logout` | Set / clear the session cookie                                                                                                                                                                                                  |
| GET            | `/api/auth/me`                         | Current session user                                                                                                                                                                                                            |
| GET            | `/api/tenants`                         | Tenants visible to the user (all for super admins, own otherwise)                                                                                                                                                               |
| GET/POST       | `/api/agents`                          | List / create agents (POST: admin+)                                                                                                                                                                                             |
| GET/PUT/DELETE | `/api/agents/[id]`                     | Update name/email; delete returns 409 if agent requested tickets (PUT/DELETE: admin+)                                                                                                                                           |
| GET/POST       | `/api/tickets`                         | `?status=&priority=` filters; create validates requester/assignee exist (POST: admin+)                                                                                                                                          |
| GET/PUT/DELETE | `/api/tickets/[id]`                    | PUT cannot change status (strict schema) (PUT/DELETE: admin+)                                                                                                                                                                   |
| GET/PATCH      | `/api/tickets/[id]/status`             | Read current/valid next statuses; PATCH enforces lifecycle + "resolved needs a comment" (all roles)                                                                                                                             |
| GET/POST       | `/api/tickets/[id]/comments`           | Comments; the author is always the signed-in user (all roles)                                                                                                                                                                   |
| GET            | `/api/tickets/[id]/related?n=3`        | weighted hybrid ranking: text cosine similarity, category match, tag Jaccard, and linked-entity overlap; the ticket detail sidebar lets you change `n` and rerun the lookup; see [TESTING.md](TESTING.md) for the test strategy |

### Related tickets

The related-tickets lookup is used on the ticket detail page. The flow is:

1. `src/app/(dashboard)/tickets/[id]/page.tsx` renders the sidebar section.
2. `src/components/related-tickets.tsx` lets the user choose how many suggestions to load and triggers a new query when they submit a different `n`.
3. `src/hooks/use-tickets.ts` turns that into a TanStack Query request to `GET /api/tickets/[id]/related?n=<N>`.
4. `src/app/api/tickets/[id]/related/route.ts` validates the ticket id, auth and `n`, then calls the service layer.
5. `src/lib/services/related-tickets.ts` loads the tenant's tickets and ranks them in memory with the pure scorer in [src/lib/services/hybrid-related-tickets.ts](src/lib/services/hybrid-related-tickets.ts).

The score combines four explainable signals (weights sum to 1, see `hybrid-related-tickets.ts` — the single source of truth):

```text
score = 0.45 * cosine_similarity(title + description)
      + 0.25 * same_category
      + 0.20 * tag_jaccard_index
      + 0.10 * linked_entity_overlap
```

- **Cosine similarity** compares lightweight hashed bag-of-words vectors built from title + description at query time (no stored embeddings yet).
- **Same category** is binary.
- **Jaccard index** compares the tag sets (`|intersection| / |union|`).
- **Linked-entity overlap** returns `1.0` when both tickets mention the same PR/epic/commit/ticket reference in their text or comments, otherwise `0.0`.

The scorer is pure TypeScript, so the same contract can later be fed by stored embeddings (e.g. pgvector) without changing the API. See [ARCHITECTURE.md](ARCHITECTURE.md#related-tickets-algorithm-and-trade-offs) for the justification and trade-offs.

**Business rules** (HTTP 400 with a clear message on violation):

1. Status lifecycle is strictly linear: `open → in_progress → resolved → closed`.
2. An unassigned ticket cannot move to `in_progress` — assign it first.
3. A ticket needs at least one comment **marked as resolution note** before it can be `resolved` (this is our reading of the spec's "comment describing the resolution": an explicit flag instead of guessing from free text).
4. Tickets can only be assigned to agents that exist in the same tenant.

## Testing strategy

See [TESTING.md](TESTING.md) for why the suite is split between pure service tests and route-level tests, which rules each group covers, and which higher-value tests are still missing.

UI components are covered through Storybook: stories double as a visual catalog and as browser-based component tests — `pnpm test` runs every story headlessly in Chromium via `@storybook/addon-vitest`, including `play`-function interaction assertions and axe accessibility checks. See [TESTING.md](TESTING.md#component-tests-via-storybook) for the rationale and conventions.

## Storybook

```bash
pnpm storybook          # dev server at http://localhost:6006 (no database needed)
pnpm build-storybook    # static build in storybook-static/
```

The sidebar lists every reusable component (`src/components/uikit/` building blocks plus dashboard pieces like the ticket card and badges), with one story per visual state — loading, error, empty, unassigned, dragging, and so on. Useful things to try:

- **Browse states**: click through a component's stories to see each variant without setting up app data.
- **Switch themes**: the toolbar's theme toggle renders any story in light or dark mode (`@storybook/addon-themes`).
- **Tweak props live**: the Controls panel lets you change props on the fly; the Docs tab shows autogenerated usage docs per component.
- **Check accessibility**: the Accessibility panel shows axe results for the selected story — the same checks that run in `pnpm test`.
- **Run stories as tests**: `npx vitest run --project=storybook` executes all stories (including their `play` interactions) headlessly in Chromium.

When adding a component, add a story per meaningful visual state; if it has callbacks or interaction logic, assert it in a `play` function — that story then guards the behavior in every test run.

## Pages

- `/login` — demo account picker (grouped by organization, with role badges)
- `/tickets` — filterable list (status, priority, assignee: my queue/unassigned/all/people), create button (admin+)
- `/tickets/new` — create form with inline validation (admin+)
- `/tickets/[id]` — detail: valid-next-status buttons, comments (all roles); assignee/priority/tags/delete (admin+)
- `/agents` — agent list + create form (admin+ only; agents are redirected to `/profile`)
- `/analytics` — tenant-wide charts (admin+)
- `/profile` — the signed-in user's own details and assigned tickets (all roles)
- `/docs` — rendered repository markdown docs (README, architecture, testing, German quick start)
- `/docs/api` — Swagger UI for the REST API contract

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
