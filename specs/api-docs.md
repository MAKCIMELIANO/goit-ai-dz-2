# API documentation

## Goal

A developer can open a Swagger UI page, read what each current API
endpoint accepts, returns, and which errors it gives, log in as the
demo user, and send a request from that page.

## Behavior

Done when:

- The app serves a Swagger UI page at `GET /docs`. The page does not
  require a session.
- `GET /docs/` opens the same Swagger UI page as `GET /docs`.
- The API description is in `docs/openapi.yaml` in OpenAPI format.
- The description is written in English.
- The Swagger UI page shows that description.
- The description covers every current API endpoint:
  `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`,
  `GET /auth/me`, `GET /media`, `POST /media`, `GET /media/:id`,
  `PATCH /media/:id`, and `DELETE /media/:id`.
- `GET /media` in the description includes the query keys `status`,
  `page`, `perPage`, and `sort=rating`.
- For each of those endpoints, the description states what the
  endpoint accepts, what it returns on success, and which errors it
  gives.
- Documented errors are the errors a client can get from that
  endpoint today: `400` for an invalid body, query, params, or
  malformed JSON; `401` when a session is missing or invalid, and
  for login with a wrong email or password; `404` when a media item
  is missing or belongs to another user; `409` when the email is
  already taken on `POST /auth/register`.
- The description includes these business rules:
  - A new item with no status gets `planned`.
  - A rating from 1 to 5 is allowed only when status is `completed`.
  - A completed item may have `rating: null`.
  - The client does not send `completedAt`. The server sets it.
  - If an item leaves `completed`, the server clears `rating` and
    `completedAt`.
  - Another user's item looks like `404`.
  - Without `sort`, `GET /media` returns newest items first.
  - With `sort=rating`, rated items come first from 5 to 1, and
    unrated items come last.
  - `GET /media` ignores unknown query keys.
- The Swagger UI page shows the demo user email `demo@example.com`
  and password `password123`.
- From the page, a developer can log in as the demo user with
  `POST /auth/login`.
- After a successful login from the page, later requests from the
  same page send the session cookie.
- After `POST /auth/logout` from the page, a later protected request
  from the same page, such as `GET /media`, returns `401`.
- The Docs section of `CLAUDE.md` has a line that `docs/openapi.yaml`
  must be updated when an endpoint changes.

## Edge cases

- A request from the page to a protected endpoint without a session
  returns `401`.
- Login from the page with a wrong password returns `401`.
- `GET /docs` and `GET /docs/` both open the documentation page when
  the visitor has no session.
- After login and then logout from the page, `GET /auth/me` from the
  same page returns `401`.

## Out of scope

- Changing the behavior of existing endpoints.
- Filtering the list by type.
- Updating `README.md`.
- Automated tests for the documentation page.
- Describing `GET /docs` as an API operation in `docs/openapi.yaml`.
- Deploy and public hosting of Swagger UI.
- A separate public HTTP URL for `docs/openapi.yaml`.
- Documenting `500` and the `Route not found` response for an unknown
  path.

## Open questions

None.
