# Architecture

SupportDesk is a full-stack support ticket platform: Next.js 15 (App Router, TypeScript strict), Tailwind CSS v4 + shadcn/ui, Drizzle ORM on PostgreSQL 16, TanStack Query v5 on the client, and Vitest for tests.

## Why Next.js API Routes instead of a separate backend

The API surface is small (two resources plus a handful of sub-resources) and is consumed exclusively by the dashboard. Route handlers under `src/app/api` give us a REST API with zero extra infrastructure: one process to build, deploy, and run in Docker, one TypeScript codebase, and shared types between server and client (`src/lib/types.ts`, Zod schemas, status constants). A separate backend would buy independent scaling and language freedom — neither is needed here, and the business logic lives in framework-agnostic service modules (`src/lib/services`) so it could be lifted into a standalone service later without rewriting it.

## Why Drizzle ORM

Drizzle keeps SQL visible instead of abstracting it away. The schema (`src/db/schema.ts`) is plain TypeScript, generates migrations deterministically (`drizzle-kit generate`), and infers row types with no codegen step. Crucially for this project, dropping to raw SQL is first-class (`sql` template tags) — the related-tickets query needs `pg_trgm` functions, `FILTER` clauses, and CTEs that most ORMs can't express. Compared to Prisma we get lighter runtime, no query engine binary, and easier custom SQL; compared to raw `postgres.js` everywhere we keep typed CRUD and relational queries (`db.query.tickets.findMany({ with: ... })`).

## Related tickets: algorithm and why shared tags + category

`GET /api/tickets/[id]/related?n=3` scores every other ticket with:

```
score = same_category                               * 0.6
      + tag_overlap_ratio                            * 0.4
```

- **Same category** is a binary support-domain signal. Tickets in the same category are more likely to be comparable work items than tickets only sharing similar wording.
- **Tag overlap** is the Jaccard ratio `|intersection| / |union|` of the two tickets' tag sets — normalized so many-tagged tickets don't dominate, and 0 when either side has no tags.

The whole computation runs in one SQL query (CTE for per-candidate tag counts, `ORDER BY score DESC LIMIT n`), so only the top N rows leave the database. The scoring formula also exists as pure TypeScript (`src/lib/services/related-scoring.ts`) — the same constants feed the SQL — so the weighting logic is unit-tested without a database. Trade-off: this intentionally prioritizes support workflow reuse over lexical similarity, so tickets that are phrased differently but live in the same category/tag space still surface together.

## Status lifecycle implementation

The lifecycle `open → in_progress → resolved → closed` is encoded once as a transition map in `src/lib/services/ticket-status.ts`:

```ts
STATUS_TRANSITIONS = { open: ["in_progress"], in_progress: ["resolved"], resolved: ["closed"], closed: [] }
```

`checkStatusChange(from, to, commentCount)` validates both rules (linear transitions; `resolved` requires ≥ 1 comment) and returns a typed result with a human-readable reason, which the API returns verbatim as the 400 error message. Enforcement is defense-in-depth:

1. **API**: status can *only* change through `PATCH /api/tickets/[id]/status`; the `PUT` update schema is `.strict()` and has no `status` field, so the rule cannot be bypassed.
2. **UI**: the detail page renders transition buttons from `getValidNextStatuses(current)` — invalid targets are never shown.

Because the same module drives both, server and client can't drift apart.

## How frontend and backend communicate

Pages are client components that talk to the REST API through a thin typed fetch wrapper (`src/lib/api-client.ts`, throws `ApiError` with the server's structured message) wrapped in TanStack Query hooks (`src/hooks/`). Query keys are hierarchical (`["tickets", "detail", id]`) so mutations invalidate precisely. Status changes and assignee changes apply optimistic cache updates with rollback on error; all mutations surface success/error toasts. Input is validated twice with Zod: react-hook-form resolvers give inline field errors in the browser, and the API re-validates every payload with the authoritative schemas in `src/lib/validations/` — the client validation is UX, the server validation is the contract.

## Trade-offs and next steps

- **No auth**: every visitor is effectively an admin; comments pick their author from a dropdown. Next step: session auth (e.g. Auth.js), derive `authorId`/permissions from the session.
- **No pagination**: list endpoints return everything, fine at demo scale. Next: cursor pagination on `GET /api/tickets` and infinite scroll.
- **Requesters are agents**: the spec has no customer table, so `requesterId` references `agents`. Next: a separate `requesters`/`users` table.
- **Client-side rendering for pages**: simplest consistent data flow with TanStack Query; SEO is irrelevant for an internal tool. Next: seed initial data via Server Components + `HydrationBoundary` to remove first-paint spinners.
- **Race window on the comment rule**: the comment count check and status update are two statements; a comment deleted between them could slip through. At this scale it's acceptable; next step is a transaction with `SELECT ... FOR UPDATE`.
- **Tests** cover the business rules and key UI behavior. Next: API-level integration tests against a disposable Postgres (Testcontainers) and a Playwright happy path.
