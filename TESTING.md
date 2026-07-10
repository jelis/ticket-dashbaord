# Testing Strategy

This repository intentionally splits backend tests into two layers:

1. Pure service tests for business rules and scoring helpers.
2. Route-level tests for HTTP behavior, auth gating, validation, and response shape.

That split keeps the fast, deterministic rule checks close to the logic while still testing the actual API contract where the behavior is enforced.

On the frontend, presentational components are covered through Storybook stories instead of classic component test files — see [Component tests via Storybook](#component-tests-via-storybook).

## Why the current tests are shaped this way

### Ticket status workflow

The strict lifecycle lives in `src/lib/services/ticket-status.ts`, so the unit tests focus there. That covers the rule itself directly: valid forward transitions, invalid back/skip transitions, the `closed` terminal state, the resolution-note requirement, and the unassigned-ticket guard.

The route test for `src/app/api/tickets/[id]/status/route.ts` exists because the enforcement point is the API handler, not only the helper. It verifies that the handler reads the ticket state, checks the resolution-note count, rejects invalid changes with HTTP 400, and returns the updated ticket DTO on success.

### Comments

The comment-form UI already has frontend validation tests, but the backend route still needs coverage because comment creation is what feeds the resolution-note rule. The route test checks that comments can be created and that the response shape is stable.

### Tickets and agents

The collection and detail route tests for tickets and agents are mostly about contract and safety:

- authentication is required,
- tenant-scoped reads are enforced,
- agent assignment is validated against existing agents,
- serializers return the DTOs the frontend expects.

The helper test for `isAssignmentOnlyUpdate` exists because that rule is tiny, pure, and easy to break accidentally.

### Related tickets

The ranking is a weighted hybrid (see [ARCHITECTURE.md](ARCHITECTURE.md#related-tickets-algorithm-and-trade-offs)): text cosine similarity 0.45, same category 0.25, tag Jaccard 0.2, linked-entity overlap 0.1. All four signals and the top-N ranking are pure functions in `src/lib/services/hybrid-related-tickets.ts`, so the unit tests (`hybrid-related-tickets.test.ts`) pin each signal's edge cases (identical/orthogonal/zero vectors, disjoint tag sets, entity overlap) and the deterministic ordering, and assert the weights sum to 1.

The takeover-suggestion score (category 0.6 + tag Jaccard 0.4) is a separate, deliberately cheaper model that runs in SQL; `related-scoring.test.ts` tests its pure specification, including the "category must match" threshold.

## Component tests via Storybook

UI components are documented and tested with [Storybook](https://storybook.js.org/) (`@storybook/nextjs-vite`). Stories live next to their components as `*.stories.tsx` — the shared building blocks in `src/components/uikit/` (buttons, fields, pills, alerts, …) plus dashboard components like `ticket-card.tsx` and the badges.

### Why Storybook instead of plain component tests

- **One artifact, three jobs.** Each story is at once a visual catalog entry (`pnpm storybook`), a rendered smoke test, and — when it has a `play` function — an interaction test with assertions. There is no separate `.test.tsx` file to keep in sync for presentational components; classic Vitest files (`*.test.tsx`, jsdom) are reserved for components with real logic such as forms and status actions.
- **Real browser, not jsdom.** Through `@storybook/addon-vitest`, every story runs as a Vitest test in headless Chromium (the `storybook` project in `vitest.config.ts`). That catches things jsdom can't represent, e.g. drag-and-drop `DataTransfer` behavior on the ticket card.
- **States are explicit.** Visual variants (unassigned, suggested, dragging, unknown category, error/loading states) are enumerated as named stories, so edge-case rendering is reviewable by eye and exercised by the test run — this is also where the component coverage comes from.
- **Accessibility checks for free.** `@storybook/addon-a11y` runs axe against every story.

### Running them

```bash
pnpm storybook                        # browse the catalog at http://localhost:6006
pnpm test                             # runs both Vitest projects: unit (jsdom) + storybook (Chromium)
npx vitest run --project=storybook    # stories only
```

Conventions for new stories: cover each meaningful visual state as its own story, and use a `play` function (with `expect`/`fn` from `storybook/test`) whenever the component has callbacks or interaction logic worth asserting.

## What else could be tested

The current suite is good for rule coverage, but a few higher-value checks would still improve confidence:

- Database-backed integration tests for the status, comment, ticket, and agent routes against a real Postgres test database (e.g. Testcontainers).
- Tenant isolation tests that prove cross-tenant reads and writes always fail.
- More failure-path tests for API error handling, especially malformed JSON, invalid IDs, and duplicate-agent conflicts.
- Ranking tests for `findRelatedTickets` against fixture data, so the data-loading layer is verified with realistic tickets rather than only the scoring helper.
- Snapshot-style DTO tests for the ticket and agent routes if the response shapes need to remain stable over time.

## Current coverage summary

The most important backend rules are now covered at the route layer:

- status lifecycle and resolution-note gate,
- ticket CRUD validation,
- agent CRUD validation,
- comment creation,
- related-ticket lookup.

The suite is still mostly mocked at the route boundary, so the next step for stronger confidence would be a small set of database integration tests.

## End-to-end checks

Playwright (`pnpm test:e2e`, needs the database running: `docker compose up -d postgres` + migrate/seed) covers:

- `e2e/login.spec.ts` — smoke test: `/login` renders the sign-in heading and demo-mode copy.
- `e2e/ticket-happy-path.spec.ts` — the full grading path through the real stack: sign in as an admin, create a ticket with an assignee, walk it `open → in_progress`, add a comment marked as resolution note, move it to `resolved`, and verify the related-tickets panel returns suggestions. It also asserts the negative rule on the way: the Resolved transition is rejected with the server's error message while no resolution note exists.

Every e2e ticket gets a unique title, so the suite is safe to re-run against a seeded database.
