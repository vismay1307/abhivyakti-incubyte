import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";

import request from "supertest";
import type { Express } from "express";
import { like } from "drizzle-orm";

import { createApp } from "../../../src/app.js";
import { env } from "../../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../../src/db/index.js";

import { events } from "../../../src/db/schema/events.js";

import {
  EventRepository,
  type CreateEventData,
} from "../../../src/repositories/event.repository.js";

import { generateToken } from "../../../src/utils/jwt.js";

describe("GET /api/events", () => {
  let app: Express;
  let database: ReturnType<typeof createDatabase>;
  let repository: EventRepository;

  let adminToken: string;
  let customerToken: string;

  const validEvent: CreateEventData = {
    event_code: "UPCOMING-TEST-MUSIC",
    name: "Music Festival",
    venue: "Ahmedabad",
    category: "Music",
    event_date: new Date("2099-06-15T12:00:00Z"),
    ticket_price: "499.99",
    available_seats: 100,
  };

  beforeAll(() => {
    if (env.NODE_ENV !== "test") {
      throw new Error("Test environment required");
    }

    if (!env.TEST_DATABASE_URL) {
      throw new Error("TEST_DATABASE_URL is required");
    }

    if (env.TEST_DATABASE_URL === env.DATABASE_URL) {
      throw new Error("Test database must be isolated");
    }

    database = createDatabase(env.TEST_DATABASE_URL);

    repository = new EventRepository(database.db);

    app = createApp(
      env.CLIENT_URL,
      undefined,
      database.db
    );

    adminToken = generateToken({
      userId: "550e8400-e29b-41d4-a716-446655440000",
      role: "admin",
    });

    customerToken = generateToken({
      userId: "550e8400-e29b-41d4-a716-446655440001",
      role: "customer",
    });
  });

  const cleanup = async () => {
    await database.db
      .delete(events)
      .where(
        like(events.event_code, "UPCOMING-TEST-%")
      );
  };

  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    if (!database) return;

    try {
      await cleanup();
    } finally {
      await closeDatabase(database.pool);
    }
  });

  it("should allow customers to retrieve upcoming events", async () => {
    const created =
      await repository.createEvent(validEvent);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: created.id,
          eventCode: validEvent.event_code,
          name: validEvent.name,
          venue: validEvent.venue,
          category: validEvent.category,
          eventDate: "2099-06-15T12:00:00.000Z",
          ticketPrice: 499.99,
          availableSeats: 100,
        }),
      ])
    );
  });

  it("should allow admins to retrieve upcoming events", async () => {
    const created =
      await repository.createEvent(validEvent);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: created.id,
        }),
      ])
    );
  });

  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/events");

    expect(response.status).toBe(401);

    expect(response.body.error.code).toBe(
      "UNAUTHORIZED"
    );
  });

  it("should reject invalid authentication tokens", async () => {
    const response = await request(app)
      .get("/api/events")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("should exclude past events", async () => {
    const past = await repository.createEvent({
      ...validEvent,
      event_code: "UPCOMING-TEST-PAST",
      event_date: new Date("2000-01-01T10:00:00Z"),
    });

    const future = await repository.createEvent({
      ...validEvent,
      event_code: "UPCOMING-TEST-FUTURE",
    });

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: past.id,
        }),
      ])
    );

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: future.id,
        }),
      ])
    );
  });

  it("should exclude events that have already started", async () => {
    const started = await repository.createEvent({
      ...validEvent,
      event_code: "UPCOMING-TEST-STARTED",
      event_date: new Date(Date.now() - 60000),
    });

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: started.id,
        }),
      ])
    );
  });

  it("should return events in ascending date order", async () => {
    const later = await repository.createEvent({
      ...validEvent,
      event_code: "UPCOMING-TEST-LATER",
      event_date: new Date("2099-12-01T10:00:00Z"),
    });

    const earlier = await repository.createEvent({
      ...validEvent,
      event_code: "UPCOMING-TEST-EARLIER",
      event_date: new Date("2099-01-01T10:00:00Z"),
    });

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);

    const testEvents = response.body.data.filter(
      (event: { eventCode: string }) =>
        event.eventCode.startsWith("UPCOMING-TEST-")
    );

    expect(
      testEvents.map(
        (event: { id: string }) => event.id
      )
    ).toEqual([
      earlier.id,
      later.id,
    ]);
  });

  it("should include sold-out upcoming events", async () => {
    const soldOut = await repository.createEvent({
      ...validEvent,
      available_seats: 0,
    });

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: soldOut.id,
          availableSeats: 0,
        }),
      ])
    );
  });

  it("should return an array even when no matching test events exist", async () => {
    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);

    const testEvents = response.body.data.filter(
      (event: { eventCode: string }) =>
        event.eventCode.startsWith("UPCOMING-TEST-")
    );

    expect(testEvents).toEqual([]);
  });

  it("should return public API field names", async () => {
    const created =
      await repository.createEvent(validEvent);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);

    const event = response.body.data.find(
      (item: { id: string }) =>
        item.id === created.id
    );

    expect(event).toBeDefined();

    expect(event).toHaveProperty("eventCode");
    expect(event).toHaveProperty("ticketPrice");
    expect(event).toHaveProperty("availableSeats");

    expect(event).not.toHaveProperty("event_code");
    expect(event).not.toHaveProperty("ticket_price");
    expect(event).not.toHaveProperty("available_seats");
  });
});