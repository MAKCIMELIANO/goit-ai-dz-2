import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("filters items by type", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    await agent.post("/media").send({ title: "Hades", type: "game" });

    const res = await agent.get("/media?type=book");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [{ title: "Dune", type: "book" }],
      totalItems: 1,
    });
  });

  it("lists every type when type is omitted", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    await agent.post("/media").send({ title: "Hades", type: "game" });

    const res = await agent.get("/media");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [
        { title: "Hades", type: "game" },
        { title: "Dune", type: "book" },
      ],
      totalItems: 2,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });

  it("returns an empty list when sorting by rating", async () => {
    const res = await agent.get("/media?sort=rating");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("sorts rated items from 5 to 1 and puts unrated items last", async () => {
    await agent.post("/media").send({
      title: "Rated five",
      type: "book",
      status: "completed",
      rating: 5,
    });
    await agent.post("/media").send({
      title: "Older three",
      type: "movie",
      status: "completed",
      rating: 3,
    });
    await agent.post("/media").send({
      title: "Newer three",
      type: "series",
      status: "completed",
      rating: 3,
    });
    await agent.post("/media").send({
      title: "Completed unrated",
      type: "game",
      status: "completed",
    });
    await agent.post("/media").send({ title: "Planned", type: "book" });

    const res = await agent.get("/media?sort=rating");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [
        { title: "Rated five", rating: 5 },
        { title: "Newer three", rating: 3 },
        { title: "Older three", rating: 3 },
        { title: "Planned", rating: null },
        { title: "Completed unrated", rating: null },
      ],
    });
  });

  it("keeps newest-first order when sort is omitted", async () => {
    await agent.post("/media").send({
      title: "Older rated",
      type: "book",
      status: "completed",
      rating: 5,
    });
    await agent.post("/media").send({ title: "Newer planned", type: "game" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Newer planned" }, { title: "Older rated" }],
    });
  });

  it("sorts by rating after filtering by status", async () => {
    await agent.post("/media").send({
      title: "Completed three",
      type: "book",
      status: "completed",
      rating: 3,
    });
    await agent.post("/media").send({
      title: "Completed five",
      type: "movie",
      status: "completed",
      rating: 5,
    });
    await agent
      .post("/media")
      .send({ title: "Planned", type: "game", status: "planned" });

    const res = await agent.get("/media?sort=rating&status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Completed five" }, { title: "Completed three" }],
      totalItems: 2,
    });
  });

  it("returns the requested page of a rating-sorted list", async () => {
    await agent.post("/media").send({
      title: "Five",
      type: "book",
      status: "completed",
      rating: 5,
    });
    await agent.post("/media").send({
      title: "Four",
      type: "movie",
      status: "completed",
      rating: 4,
    });
    await agent.post("/media").send({
      title: "Three",
      type: "series",
      status: "completed",
      rating: 3,
    });
    await agent.post("/media").send({ title: "Unrated", type: "game" });

    const res = await agent.get("/media?sort=rating&page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "Three" }, { title: "Unrated" }],
      page: 2,
      perPage: 2,
      totalItems: 4,
      totalPages: 2,
    });
  });

  it("rejects an invalid sort value", async () => {
    const res = await agent.get("/media?sort=title");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
  });

  it.each(["comic", "", "Book", " book"])(
    "rejects an invalid type value %j",
    async (type) => {
      const res = await agent.get("/media").query({ type });

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.type");
    },
  );

  it("rejects more than one type in one request", async () => {
    const res = await agent.get("/media?type=book&type=movie");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });

  it("returns an empty list when no item matches the type", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media?type=game");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("filters by type and status together", async () => {
    await agent
      .post("/media")
      .send({ title: "Completed book", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Planned book", type: "book", status: "planned" });
    await agent
      .post("/media")
      .send({ title: "Completed game", type: "game", status: "completed" });

    const res = await agent.get("/media?type=book&status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Completed book" }],
      totalItems: 1,
    });
  });

  it("sorts by rating after filtering by type", async () => {
    await agent.post("/media").send({
      title: "Book three",
      type: "book",
      status: "completed",
      rating: 3,
    });
    await agent.post("/media").send({
      title: "Book five",
      type: "book",
      status: "completed",
      rating: 5,
    });
    await agent.post("/media").send({
      title: "Movie five",
      type: "movie",
      status: "completed",
      rating: 5,
    });

    const res = await agent.get("/media?type=book&sort=rating");

    expect(res.body).toMatchObject({
      items: [{ title: "Book five" }, { title: "Book three" }],
      totalItems: 2,
    });
  });

  it("returns the requested page of a type-filtered list", async () => {
    await agent.post("/media").send({ title: "First book", type: "book" });
    await agent.post("/media").send({ title: "Game", type: "game" });
    await agent.post("/media").send({ title: "Second book", type: "book" });
    await agent.post("/media").send({ title: "Third book", type: "book" });

    const res = await agent.get("/media?type=book&page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First book" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("filters, sorts, and paginates together", async () => {
    await agent.post("/media").send({
      title: "Completed three",
      type: "book",
      status: "completed",
      rating: 3,
    });
    await agent.post("/media").send({
      title: "Completed five",
      type: "book",
      status: "completed",
      rating: 5,
    });
    await agent.post("/media").send({
      title: "Completed four",
      type: "book",
      status: "completed",
      rating: 4,
    });
    await agent.post("/media").send({
      title: "Planned book",
      type: "book",
      status: "planned",
    });
    await agent.post("/media").send({
      title: "Completed movie",
      type: "movie",
      status: "completed",
      rating: 5,
    });

    const res = await agent.get(
      "/media?type=book&status=completed&sort=rating&page=1&perPage=2",
    );

    expect(res.body).toMatchObject({
      items: [{ title: "Completed five" }, { title: "Completed four" }],
      page: 1,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("returns an empty page past the last filtered page", async () => {
    await agent.post("/media").send({ title: "First book", type: "book" });
    await agent.post("/media").send({ title: "Second book", type: "book" });
    await agent.post("/media").send({ title: "Game", type: "game" });

    const res = await agent.get("/media?type=book&page=3&perPage=2");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      page: 3,
      perPage: 2,
      totalItems: 2,
      totalPages: 1,
    });
  });

  it("ignores an unknown query key when filtering by type", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    await agent.post("/media").send({ title: "Hades", type: "game" });

    const res = await agent.get("/media?type=book&foo=1");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items when sorting by rating", async () => {
    await agent.post("/media").send({
      title: "Dune",
      type: "book",
      status: "completed",
      rating: 4,
    });

    const res = await agent.get("/media?sort=rating");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items when filtering by type", async () => {
    await agent.post("/media").send({ title: "Hades II", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [{ title: "Hades II" }],
      totalItems: 1,
    });
  });
});
