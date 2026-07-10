# Architecture

SupportDesk is a full-stack support ticket platform: Next.js 15 (App Router, TypeScript strict), Tailwind CSS v4 + shadcn/ui, Drizzle ORM on PostgreSQL 16, TanStack Query v5 on the client, and Vitest + Playwright for tests.

## Why Next.js API Routes instead of a separate backend

The API surface is small (two resources plus a handful of sub-resources) and is consumed exclusively by the dashboard. Route handlers under `src/app/api` give us a REST API with zero extra infrastructure: one process to build, deploy, and run in Docker, one TypeScript codebase, and shared types between server and client (`src/lib/types.ts`, Zod schemas, status constants). A separate backend would buy independent scaling and language freedom — neither is needed here, and the business logic lives in framework-agnostic service modules (`src/lib/services`) so it could be lifted into a standalone service later without rewriting it.

## Why Drizzle ORM

Drizzle keeps SQL visible instead of abstracting it away. The schema (`src/db/schema.ts`) is plain TypeScript, generates migrations deterministically (`drizzle-kit generate`), and infers row types with no codegen step. Dropping to raw SQL is first-class (`sql` template tags) — the takeover-suggestion query (`src/lib/services/ticket-suggestions.ts`) uses CTEs and pairwise tag-overlap aggregation that most ORMs can't express. Compared to Prisma we get lighter runtime, no query engine binary, and easier custom SQL; compared to raw `postgres.js` everywhere we keep typed CRUD and relational queries (`db.query.tickets.findMany({ with: ... })`).

## Why Storybook

The UI is built from a small kit of reusable components (`src/components/uikit/` plus dashboard pieces like the ticket card and badges), and Storybook is what keeps that kit honest. Each story is three things at once: a browsable catalog entry (`pnpm storybook`) that shows every visual state — loading, error, empty, unassigned, dragging — as a named story; a component test, because `pnpm test` runs every story headlessly in real Chromium via `@storybook/addon-vitest` (with `play`-function interaction assertions where the component has behavior); and an accessibility check, since `@storybook/addon-a11y` runs axe against each story. That means one artifact to maintain instead of a separate test file per presentational component, and edge-case rendering that is both reviewable by eye and enforced by CI. Classic jsdom test files are reserved for components with real logic (forms, status actions). Rationale and conventions in detail: [TESTING.md](TESTING.md#component-tests-via-storybook).

## Related tickets: algorithm and trade-offs

`GET /api/tickets/[id]/related?n=3` ranks every other ticket of the tenant with a weighted hybrid score. The weights live once, as named constants, in `src/lib/services/hybrid-related-tickets.ts`:

```text
score = 0.45 * cosine_similarity(title + description)
      + 0.25 * same_category
      + 0.20 * tag_jaccard_index
      + 0.10 * linked_entity_overlap
```

- **Cosine similarity** compares lightweight hashed bag-of-words vectors (64 dims) built from title + description at query time. The schema stores no embeddings yet; because the scorer only sees a vector, stored embeddings (e.g. pgvector) can replace the hashed ones later without touching the ranking code.
- **Same category** is binary — tickets about the same product area are more likely to share a fix.
- **Tag Jaccard** is `|intersection| / |union|` of the tag sets — normalized so many-tagged tickets don't dominate, 0 when either side has no tags.
- **Linked-entity overlap** is binary: `1.0` when both tickets mention the same PR, epic, commit hash, or `#ticket` reference in title/description/comments — a strong signal that two tickets trace back to the same change.

**Why this mix:** text similarity alone misses tickets that describe the same problem in different words; category/tags alone surface superficially similar tickets. Weighting text highest but backing it with structured signals keeps results explainable — the UI can show "same category, tag overlap 0.4" next to each suggestion, which matters for agent trust.

**Trade-offs:** the ranking runs in memory over all of the tenant's tickets (with comments) per request — fine at demo scale, and the service boundary makes the next steps mechanical: pre-filter candidates in SQL (same category or ≥1 shared tag), then store embeddings and let pgvector do the top-N. The `pg_trgm` extension and trigram index from migration 0000 are currently unused by the ranking (an earlier SQL implementation used them); they're kept for future server-side text search.

**Where it lives:** `related-tickets.ts` (loads tenant tickets, maps rows), `hybrid-related-tickets.ts` (pure scoring, unit-tested), `app/api/tickets/[id]/related/route.ts` (validation + auth), `components/related-tickets.tsx` + `hooks/use-tickets.ts` (UI with adjustable `n`).

**Takeover suggestions** ("you solved a similar ticket — take this one over" on the list page) deliberately use a cheaper two-signal score (category 0.6 + tag Jaccard 0.4, threshold: category must match). They run inside every ticket-list request, so the comparison stays entirely in PostgreSQL (`ticket-suggestions.ts`) and never loads ticket text; `related-scoring.ts` is the pure, unit-tested specification of that SQL.

## Status lifecycle implementation

The lifecycle `open → in_progress → resolved → closed` is encoded once as a transition map in `src/lib/services/ticket-status.ts`. Two project-specific readings of the spec, both intentional:

1. **"At least one comment describing the resolution"** is modeled as an explicit `isResolutionNote` flag on comments rather than guessing from free text — moving to `resolved` requires ≥ 1 flagged comment, and the flagged comment is what the UI surfaces as the solution on related tickets.
2. **An unassigned ticket cannot move to `in_progress`** — work shouldn't start without an owner. `getValidNextStatuses(status, assigneeId)` hides the transition and `checkStatusChange` rejects it server-side with an actionable message.

Enforcement is defense-in-depth:

1. **API**: status changes only through `PATCH /api/tickets/[id]/status`; the `PUT` update schema is `.strict()` and has no `status` field, so the rule cannot be bypassed. The PATCH handler runs read → rule check → write inside one transaction with the ticket row locked (`SELECT ... FOR UPDATE`), so concurrent transitions or comment changes can't slip between check and write.
2. **UI**: the detail page renders transition buttons from `getValidNextStatuses(current, assigneeId)` — invalid targets are never shown, and rule violations from the API surface as toasts with the server's message.

Because the same module drives both, server and client can't drift apart.

## Authentication & roles

Sign-in is demo-grade by design: `/login` lists every seeded account and one click sets an HMAC-signed `httpOnly` cookie (`<agentId>.<hmac>`, no expiry/revocation — a real deployment would swap in an auth provider). The signing secret comes from `SESSION_SECRET` with a checked-in demo fallback, so preview deployments boot without configuration; set a real secret for anything beyond demos. Three roles: **super admin** (platform-level, no tenant, may switch tenants), **admin** (manages their tenant), **agent** (works tickets: status flow, comments, assignment). Every route handler enforces this server-side via `requireAuth` (`src/lib/services/auth.ts`): management endpoints demand admin+, comment authorship always comes from the session, and UI gating (hidden nav, redirects) is convenience on top, never the boundary.

## How frontend and backend communicate

Pages are client components that talk to the REST API through a thin typed fetch wrapper (`src/lib/api-client.ts`, throws `ApiError` with the server's structured message) wrapped in TanStack Query hooks (`src/hooks/`). Query keys are hierarchical (`["tickets", "detail", id]`) so mutations invalidate precisely. Status changes and assignee changes apply optimistic cache updates with rollback on error; all mutations surface success/error toasts. Input is validated twice with Zod: react-hook-form resolvers give inline field errors in the browser, and the API re-validates every payload with the authoritative schemas in `src/lib/validations/` — the client validation is UX, the server validation is the contract.

## Multi-tenancy

Multiple organisations share one deployment and one database; tickets, agents and comments are isolated per tenant. The model is **shared schema, row-level discriminator**: a `tenants` table plus a `tenant_id` column (FK, indexed, `ON DELETE CASCADE`) on `agents` (nullable only for super admins) and `tickets` (`NOT NULL`). Comments and tags carry no tenant column — they hang off a ticket and are isolated transitively through it. Agent emails are unique **per tenant** (`UNIQUE(tenant_id, email)`), not globally, so one organisation can't collide with or probe another's addresses.

**How tenancy is resolved end-to-end:**

1. **Session first** — `requireAuth` locks admins and agents to the tenant on their own agent row. Any `x-tenant-id` header or `tenant_id` cookie they send is ignored, so a forged header can never cross tenants.
2. **Super admins** pick their tenant explicitly: the sidebar's organization switcher (`tenant-switcher.tsx`, backed by `GET /api/tenants`) persists the choice in a `tenant_id` cookie via `TenantProvider`, and the API client also sends it as the `x-tenant-id` header (header wins, cookie is fallback — `resolveTenant` in `services/tenants.ts`). Missing tenant → 400, unknown → 404. Switching tenants resets the entire TanStack Query cache so nothing leaks between organisations in client state.
3. **Data isolation** — the resolved `tenantId` is a required parameter of every service function; each query filters by it and each insert stamps it server-side (`tenant_id` is not part of any request schema). Cross-tenant reads look identical to "not found" (404), and cross-tenant references are impossible: requester/assignee/comment-author checks (`agentExists`) are tenant-scoped too.

For defense-in-depth beyond the application layer, Postgres row-level security (`CREATE POLICY ... USING (tenant_id = current_setting('app.tenant_id')::int)`) is the natural next step.

## Trade-offs and next steps

- **Demo-grade auth**: one-click login without passwords is deliberate (every role is explorable in seconds), and `GET /api/auth/users` is unauthenticated to power it — it exposes seeded names/emails and would be removed/rate-limited in production. Next: a real provider (Auth.js), session expiry, and tenant membership as its own table.
- **No pagination**: list endpoints return everything; comment counts are already aggregated in SQL. Next: cursor pagination on `GET /api/tickets` and infinite scroll.
- **Hybrid filtering**: status/priority/category filter server-side via query params; free-text search and the assignee quick-filter run client-side over the loaded list. Consistent-enough at demo scale; with pagination, search moves server-side (that's where the unused trigram index comes in).
- **`PUT /api/tickets/[id]` accepts partial bodies** — semantically closer to PATCH; kept as PUT with a `.strict()` schema so unknown/forbidden fields (like `status`) are rejected rather than ignored.
- **Requesters are agents**: the spec has no customer table, so `requesterId` references `agents`. Next: a separate `requesters`/`users` table.
- **Client-side rendering for pages**: simplest consistent data flow with TanStack Query; SEO is irrelevant for an internal tool. Next: seed initial data via Server Components + `HydrationBoundary` to remove first-paint spinners.
- **Tests** cover the business rules (pure service tests), the API contract (route tests with mocked persistence), key UI behavior (Storybook-driven component tests), and one Playwright happy path through the full stack. Next: API-level integration tests against a disposable Postgres (Testcontainers).
- **Closing the loop on knowledge reuse**: the pieces for a learning system are already in place. An LLM check could verify that a comment flagged as resolution note actually describes a fix (rejecting "fixed it"-style notes before they gate the lifecycle). And when an agent accepts a suggested resolution ("Accept suggested resolution" on the detail page) but the ticket's final resolution note ends up different, that divergence is a labeled training signal — store it (`suggested_from_ticket_id` + accepted/overridden on the resolution note) and use it to re-rank future suggestions toward what actually helped rather than what merely looked similar.
- **Desktop-first UI**: the layout targets the desktop screens agents actually work on; tablet and phone get functional but unpolished views. Next: mobile optimization — responsive layouts for the ticket detail sidebar and list (stacked instead of two-column below `lg`), touch-friendly targets for the status/priority actions, and a condensed navigation. This pairs with the PWA idea below: an installable app is only worth it once the small-screen experience holds up.
- **Product ideas parked deliberately**: admin-configurable workflow blueprints (which statuses exist and how they connect — the transition map is already data, not code), white-label theming per tenant, provisioning tenants from an external directory instead of manually, and shipping the dashboard as an installable PWA (web manifest + app icon/logo + service worker) so agents can launch it like a native app.
