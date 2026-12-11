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
import { like, eq } from "drizzle-orm";

import { createApp } from "../../../src/app.js";
import { env } from "../../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../../src/db/index.js";

import { events } from "../../../src/db/schema/events.js";
import { generateToken } from "../../../src/utils/jwt.js";

describe("POST /api/events", () => {
  let app: Express;
  let database: ReturnType<typeof createDatabase>;

  let adminToken: string;
  let customerToken: string;

  const validEvent = {
    eventCode: "CREATE-TEST-MUSIC",
    name: "Music Festival",
    venue: "Ahmedabad",
    category: "Music",
    eventDate: "2099-02-15T18:00:00+05:30",
    ticketPrice: 499.99,
    availableSeats: 100,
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
        like(events.event_code, "CREATE-TEST-%")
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

  it("should allow an admin to create an event", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);

    expect(response.status).toBe(201);

    expect(response.body).toMatchObject({
      success: true,
      message: "Event created successfully",
      data: {
        eventCode: validEvent.eventCode,
        name: validEvent.name,
        venue: validEvent.venue,
        category: validEvent.category,
        eventDate: "2099-02-15T12:30:00.000Z",
        ticketPrice: 499.99,
        availableSeats: 100,
      },
    });

    expect(response.body.data.id).toBeDefined();
    expect(response.body.data.createdAt).toBeDefined();
    expect(response.body.data.updatedAt).toBeDefined();
  });

  it("should persist the event in PostgreSQL", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);

    expect(response.status).toBe(201);

    const [storedEvent] = await database.db
      .select()
      .from(events)
      .where(
        eq(events.event_code, validEvent.eventCode)
      );

    expect(storedEvent).toMatchObject({
      id: response.body.data.id,
      event_code: validEvent.eventCode,
      ticket_price: "499.99",
      available_seats: 100,
    });
  });

  it("should reject event creation by customers", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${customerToken}`)
      .send(validEvent);

    expect(response.status).toBe(403);

    expect(response.body.error.code).toBe("FORBIDDEN");

    const records = await database.db
      .select()
      .from(events)
      .where(
        eq(events.event_code, validEvent.eventCode)
      );

    expect(records).toHaveLength(0);
  });

  it("should reject requests without authentication", async () => {
    const response = await request(app)
      .post("/api/events")
      .send(validEvent);

    expect(response.status).toBe(401);

    expect(response.body.error.code).toBe(
      "UNAUTHORIZED"
    );
  });

  it("should reject invalid authentication tokens", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", "Bearer invalid-token")
      .send(validEvent);

    expect(response.status).toBe(401);
  });

  it("should reject expired authentication tokens", async () => {
    const expiredToken = generateToken(
      {
        userId: "550e8400-e29b-41d4-a716-446655440000",
        role: "admin",
      },
      env.JWT_SECRET,
      -1
    );

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${expiredToken}`)
      .send(validEvent);

    expect(response.status).toBe(401);
  });

  it("should reject missing required fields", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Music Festival",
      });

    expect(response.status).toBe(400);

    expect(response.body.error.code).toBe(
      "VALIDATION_ERROR"
    );
  });

  it.each([
    { ticketPrice: -100 },
    { availableSeats: -1 },
    { availableSeats: 1.5 },
    { eventDate: "invalid-date" },
    { eventCode: "   " },
  ])("should reject invalid event data: %j", async (invalidData) => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent,
        ...invalidData,
      });

    expect(response.status).toBe(400);

    const records = await database.db
      .select()
      .from(events)
      .where(
        like(events.event_code, "CREATE-TEST-%")
      );

    expect(records).toHaveLength(0);
  });

  it("should reject unknown fields", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent,
        role: "admin",
      });

    expect(response.status).toBe(400);
  });

  it("should reject duplicate event codes", async () => {
    const first = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);

    expect(first.status).toBe(201);

    const second = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);

    expect(second.status).toBe(409);

    expect(second.body.error).toMatchObject({
      code: "CONFLICT",
      message: "Event code already exists",
    });
  });

  it("should reject duplicate codes with different casing", async () => {
    const first = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);

    expect(first.status).toBe(201);

    const second = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent,
        eventCode: "  create-test-music  ",
      });

    expect(second.status).toBe(409);
  });

  it("should prevent concurrent duplicate event creation", async () => {
    const responses = await Promise.all([
      request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(validEvent),

      request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(validEvent),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const records = await database.db
      .select()
      .from(events)
      .where(
        eq(events.event_code, validEvent.eventCode)
      );

    expect(records).toHaveLength(1);
  });

  it("should allow sold-out events", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent,
        availableSeats: 0,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.availableSeats).toBe(0);
  });

  it("should allow free events", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent,
        ticketPrice: 0,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.ticketPrice).toBe(0);
  });
});