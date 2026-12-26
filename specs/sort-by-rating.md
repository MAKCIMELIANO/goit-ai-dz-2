# Sort the list by rating

## Goal

A client can ask `GET /media` to return the current user's media list
ordered by rating.

## Behavior

Done when:

- The client requests sorting by rating with the query `sort=rating` on
  `GET /media`.
- When `sort` is omitted, `GET /media` returns items newest first, as it
  does today.
- When `sort=rating`, rated items come first, from rating 5 down to
  rating 1.
- Items without a rating come after every rated item.
- Items with the same rating, and items without a rating, keep the
  current order: newest first.
- Sorting by rating works together with the status filter. The server
  filters first, then sorts the matching items.
- Sorting by rating works together with pagination. The server sorts
  the matching items, then returns the requested page. `totalItems` and
  `totalPages` count the matching items.
- If `sort` is present and is not `rating`, `GET /media` returns 400.
- `GET /media` still returns only the current user's items.
- Rating values used for ordering stay integers from 1 to 5, and only
  on completed items, as in `PRD.md`.

## Edge cases

- A completed item with no rating is listed after every rated item.
- An item that is not completed has no rating and is listed after every
  rated item.
- An empty list stays empty. The response is 200 with no items.
- Two or more items with the same rating are ordered newest first.
- `GET /media?sort=rating&status=completed` returns only completed
  items, ordered by rating.
- `GET /media?sort=rating&page=2&perPage=2` returns the second page of
  the rating-sorted list.

## Out of scope

- Filtering the list by type.
- API documentation and the Swagger UI page.
- Changing how a rating is set, cleared, or validated.
- Changing create, read, update, or delete of a single item.
- Sorting by fields other than rating.
- Choosing ascending rating order.

## Open questions

None.
