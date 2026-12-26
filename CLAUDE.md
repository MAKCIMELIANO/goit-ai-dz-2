# mediateka-api

Local REST API for a personal list of books, movies, series, and games.
Stack: Node.js 24, Express 5, Prisma 7, SQLite, Zod 4.

Reuse the helpers and schemas below. Keep request flow as
router → `validate` → controller → service → Prisma.

## Reuse

Use these instead of new helpers or schemas.

### Helpers

- `hashToken` in `src/helpers/hash-token.ts`: SHA-256 of a session token.
- `validate` in `src/middleware/validate.ts`: parse `body`, `query`, and
  `params` with Zod. Parsed `query` and `params` go to `res.locals`.
- `authenticate`, `getAuthUser`, `readSessionToken`, `setSessionCookie`,
  and `clearSessionCookie` in `src/middleware/authenticate.ts`.
- `errorHandler` in `src/middleware/error-handler.ts`.
- `notFound` in `src/middleware/not-found.ts`.
- `applyCompletionRule` in `src/media/completion-rule.ts`: derive
  `status`, `rating`, and `completedAt`.
- `env` in `src/config/env.ts`.
- `prisma` in `src/db/prisma.ts`.
- `SESSION_TTL_MS` in `src/auth/auth.service.ts`.

### Schemas

- Auth: `registerSchema`, `loginSchema` in `src/auth/auth.schema.ts`.
- Media: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`,
  `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`,
  `mediaIdParamsSchema` in `src/media/media.schema.ts`.
- Env: schema in `src/config/env.ts`. Add a new env var there first.

Body schemas use `z.strictObject`. Query and params schemas use
`z.object`.

## Checks

Run these after a code change. Done when each command has been run and
its result is known.

```sh
npm run lint
npm run typecheck
npm run format:check
```

`npm test` is omitted here: it deletes `test.db` and runs
`prisma migrate deploy`.

## Pitfalls

- Read `.env.example` for env names. Keep `.env` unread.
- SQLite lives in a local file (`DATABASE_URL=file:./dev.db`).
- Every `/media` route needs a session (`mediaRouter.use(authenticate)`).
- Another user's media item returns 404, not 403.
- Rating 1–5 is allowed only when status is `completed`. That rule is in
  `applyCompletionRule`, not in the Zod media schemas.
- A completed item may keep `rating: null`.
- Clients cannot send `completedAt`. The server sets it.
- Leaving `completed` clears `rating` and `completedAt`.
- `listMediaQuerySchema` strips unknown query keys. It does not reject
  them.
- `GET /media` filters by `type` and `status`, paginates, and accepts
  `sort=rating`. Default order is newest `createdAt`, then newest `id`.
  With `sort=rating`, rated items come first from 5 to 1, unrated items
  last, and ties keep the default order. Any other `sort` value returns 400. Any `type` other than `book`, `movie`, `series`, or `game`
  returns 400.
- Official `npm run lint` and `npm run format:check` currently fail on
  files under `.agents/`. Project source under `src/` and `prisma/` is
  clean for those tools.
- On Windows PowerShell, call `curl.exe`. `curl` may run
  `Invoke-WebRequest`.

## Docs

- `PRD.md`: product purpose, audience, current functions, business
  rules, and open questions. Read it before changing product behavior,
  adding or changing an endpoint, or writing a feature spec.
- `ROADMAP.md`: prioritized tasks and their status. Read it before
  choosing, starting, or finishing a task.
- `specs/`: feature specs. Read the matching spec before planning or
  implementing a feature.
- `docs/openapi.yaml`: OpenAPI description of the current API. Update it
  when an endpoint changes.
