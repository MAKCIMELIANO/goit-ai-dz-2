# Filter the list by type

## Goal

A client can ask `GET /media` to return only the current user's media
items of one type.

## Behavior

Done when:

- The client requests a type filter with the query `type` on
  `GET /media`. Allowed values are `book`, `movie`, `series`, and
  `game`.
- When `type` is omitted, `GET /media` returns items of every type, as
  it does today.
- When `type` is present, `GET /media` returns only items of that type.
- One request accepts only one `type` value.
- The type filter works together with the status filter. The server
  keeps items that match both `type` and `status`.
- The type filter works together with sorting. The server filters
  first, then sorts the matching items.
- The type filter works together with pagination. The server filters
  the matching items, then returns the requested page. `totalItems` and
  `totalPages` count the matching items.
- When `type`, `status`, `sort`, and pagination are all present, the
  server filters first, then sorts, then returns the requested page.
- If `type` is present and is not exactly `book`, `movie`, `series`, or
  `game`, `GET /media` returns 400.
- `GET /media` still returns only the current user's items.
- Item types stay `book`, `movie`, `series`, and `game`, as in
  `PRD.md`.
- `GET /media` still ignores unknown query keys.

## Edge cases

- `GET /media?type=book` returns only books.
- `GET /media?type=comic` returns 400.
- `GET /media?type=` returns 400.
- `GET /media?type=Book` returns 400.
- `GET /media?type= book` returns 400.
- `GET /media?type=book&type=movie` returns 400.
- If no item matches the type filter, the response is 200 with no
  items, `totalItems` 0, and `totalPages` 0.
- `GET /media?type=book&status=completed` returns only completed books.
- `GET /media?type=book&sort=rating` returns only books, ordered by
  rating.
- `GET /media?type=book&page=2&perPage=2` returns the second page of
  the user's books.
- `GET /media?type=book&status=completed&sort=rating&page=1&perPage=2`
  returns the first page of completed books, ordered by rating.
- If `page` is past the last page of the filtered list, the response
  is 200 with no items.
- Another user's items of the requested type are not listed.

## Out of scope

- Selecting more than one type in one request.
- Filtering the list by title.
- Changing the status filter, sorting, or pagination, except that they
  work together with `type`.
- Changing create, read, update, or delete of a single item.
- Changing how an item type is stored.

## Open questions

None.
