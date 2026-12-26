# PRD: mediateka-api

## Product

Mediateka is a local REST API for a learning project. There is no
frontend. A client uses `curl`, Postman, or another HTTP client.

Each user is one person. That person keeps a private list of books,
movies, series, and games.

## Audience

A person who tracks their own media. Users do not see each other's
items.

## Main functions

- Register, log in, log out, and read the current user.
- Create, list, read, update, and delete media items.
- Filter the list by status.
- Filter the list by type.
- Paginate the list.

Each item has a title, a type, a status, an optional rating, and a
completion date.

Types: `book`, `movie`, `series`, `game`.

Statuses: `planned`, `in_progress`, `completed`.

## Business rules

- Each user has a private list. Users do not see each other's items.
- A rating is an integer from 1 to 5.
- A rating exists only on a completed item.
- A completed item may have no rating.
- Item type is one of: book, movie, series, game.
- Item status is one of: planned, in progress, completed.
- The default status of a new item is planned.
- The server sets the completion date. The client does not send it.
- If an item leaves completed, its rating and completion date are
  cleared.
- A missing item and another user's item both look like "not found".

## Open questions

- The product owner does not know whether automated tests are part of
  the product process.
- The product owner does not know the deploy target. The project runs
  locally today. A later Vercel deploy was mentioned as a possibility,
  not as a decision.
- Can a client clear a rating on an item that stays completed?
