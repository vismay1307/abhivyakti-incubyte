import {
  describe,
  expect,
  it,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";

import request from "supertest";

import { eq, like, inArray } from "drizzle-orm";

import { createApp } from "../../../src/app.js";
import { env } from "../../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../../src/db/index.js";

import { users } from "../../../src/db/schema/users.js";
import { events } from "../../../src/db/schema/events.js";
import { bookings } from "../../../src/db/schema/bookings.js";

import { generateToken } from "../../../src/utils/jwt.js";


describe("POST /api/events/:id/book", () => {
  let database: ReturnType<typeof createDatabase>;
  let app: ReturnType<typeof createApp>;

  let userId: string;
  let eventId: string;
  let customerToken: string;


  const cleanup = async () => {
    const testUsers = await database.db
      .select({ id: users.id })
      .from(users)
      .where(
        like(users.email, "booking-api-test-%@example.com")
      );

    const ids = testUsers.map((user) => user.id);

    if (ids.length > 0) {
      await database.db
        .delete(bookings)
        .where(inArray(bookings.user_id, ids));
    }

    await database.db
      .delete(events)
      .where(like(events.event_code, "BOOKING-API-TEST-%"));

    await database.db
      .delete(users)
      .where(
        like(users.email, "booking-api-test-%@example.com")
      );
  };


  beforeAll(() => {
    if (
      env.NODE_ENV !== "test" ||
      !env.TEST_DATABASE_URL ||
      env.TEST_DATABASE_URL === env.DATABASE_URL
    ) {
      throw new Error("Isolated test database required");
    }

    database = createDatabase(env.TEST_DATABASE_URL);

    app = createApp(
      env.CLIENT_URL,
      undefined,
      database.db
    );
  });


  beforeEach(async () => {
    await cleanup();

    const [user] = await database.db
      .insert(users)
      .values({
        full_name: "Booking API Customer",
        email: "booking-api-test-user@example.com",
        password_hash: "test-hash",
        role: "customer",
      })
      .returning();

    if (!user) {
      throw new Error("Failed to create test user");
    }

    userId = user.id;

    customerToken = generateToken({
      userId,
      role: "customer",
    });


    const [event] = await database.db
      .insert(events)
      .values({
        event_code: "BOOKING-API-TEST-MUSIC",
        name: "Music Festival",
        venue: "Ahmedabad",
        category: "Music",
        event_date: new Date("2099-06-15T12:00:00Z"),
        ticket_price: "499.99",
        available_seats: 5,
      })
      .returning();

    if (!event) {
      throw new Error("Failed to create test event");
    }

    eventId = event.id;
  });


  afterAll(async () => {
    if (!database) return;

    try {
      await cleanup();
    } finally {
      await closeDatabase(database.pool);
    }
  });


  const bookEvent = (
    body: Record<string, unknown>,
    id = eventId
  ) => {
    return request(app)
      .post(`/api/events/${id}/book`)
      .set("Authorization", `Bearer ${customerToken}`)
      .send(body);
  };


  const getInventory = async () => {
    const [event] = await database.db
      .select()
      .from(events)
      .where(eq(events.id, eventId));

    return event?.available_seats;
  };


  const getBookings = async () => {
    return database.db
      .select()
      .from(bookings)
      .where(eq(bookings.event_id, eventId));
  };


  it("should book tickets successfully", async () => {
    const response = await bookEvent({
      tickets: 2,
    });

    expect(response.status).toBe(201);

    expect(response.body).toMatchObject({
      success: true,
      message: "Booking confirmed successfully",
      data: {
        userId,
        eventId,
        tickets: 2,
        totalPrice: "999.98",
        status: "confirmed",
      },
    });

    expect(response.body.data.id).toBeDefined();
    expect(await getInventory()).toBe(3);
  });


  it("should persist booking in the database", async () => {
    const response = await bookEvent({
      tickets: 2,
    });

    const records = await getBookings();

    expect(records).toHaveLength(1);

    expect(records[0]?.id).toBe(
      response.body.data.id
    );

    expect(records[0]?.user_id).toBe(userId);
  });


  it("should reject requests without authentication", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .send({ tickets: 2 });

    expect(response.status).toBe(401);
    expect(await getInventory()).toBe(5);
  });


  it("should reject invalid tokens", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", "Bearer invalid-token")
      .send({ tickets: 2 });

    expect(response.status).toBe(401);
  });


  it("should reject an invalid event ID", async () => {
    const response = await bookEvent(
      { tickets: 2 },
      "invalid-id"
    );

    expect(response.status).toBe(400);
  });


  it("should return 404 for a nonexistent event", async () => {
    const response = await bookEvent(
      { tickets: 2 },
      "550e8400-e29b-41d4-a716-446655440099"
    );

    expect(response.status).toBe(404);
  });


  it.each([
    {},
    { tickets: 0 },
    { tickets: -1 },
    { tickets: 1.5 },
    { tickets: "2" },
    { tickets: null },
    { tickets: 2147483648 },
    { tickets: 2, totalPrice: 1 },
    { tickets: 2, userId: "another-user" },
    { tickets: 2, status: "confirmed" },
  ])("should reject invalid body: %j", async (body) => {
    const response = await bookEvent(body);

    expect(response.status).toBe(400);
    expect(await getInventory()).toBe(5);
    expect(await getBookings()).toHaveLength(0);
  });


  it("should reject insufficient available seats", async () => {
    const response = await bookEvent({
      tickets: 6,
    });

    expect(response.status).toBe(409);

    expect(response.body.error.code).toBe(
      "INSUFFICIENT_SEATS"
    );

    expect(await getInventory()).toBe(5);
    expect(await getBookings()).toHaveLength(0);
  });


  it("should reject a past event", async () => {
    await database.db
      .update(events)
      .set({
        event_date: new Date("2000-01-01T10:00:00Z"),
      })
      .where(eq(events.id, eventId));

    const response = await bookEvent({
      tickets: 2,
    });

    expect(response.status).toBe(400);

    expect(response.body.error.code).toBe(
      "EVENT_ALREADY_STARTED"
    );

    expect(await getInventory()).toBe(5);
  });


  it("should allow booking all available seats", async () => {
    const response = await bookEvent({
      tickets: 5,
    });

    expect(response.status).toBe(201);
    expect(await getInventory()).toBe(0);
  });


  it("should reject booking a sold-out event", async () => {
    await bookEvent({ tickets: 5 });

    const response = await bookEvent({
      tickets: 1,
    });

    expect(response.status).toBe(409);
    expect(await getInventory()).toBe(0);
    expect(await getBookings()).toHaveLength(1);
  });


  it("should prevent concurrent API requests from overbooking", async () => {
    const responses = await Promise.all([
      bookEvent({ tickets: 4 }),
      bookEvent({ tickets: 4 }),
    ]);

    expect(
      responses.map((response) => response.status).sort()
    ).toEqual([201, 409]);

    expect(await getInventory()).toBe(1);
    expect(await getBookings()).toHaveLength(1);
  });

  it("should reject booking using a deleted user's token", async () => {
  // Token remains valid, but user no longer exists.
  await database.db
    .delete(users)
    .where(eq(users.id, userId));

  const response = await bookEvent({
    tickets: 2,
  });

  expect(response.status).toBe(401);

  expect(response.body.error.code).toBe(
    "UNAUTHORIZED"
  );
});

it("should preserve inventory when booking user no longer exists", async () => {
  await database.db
    .delete(users)
    .where(eq(users.id, userId));

  const response = await bookEvent({
    tickets: 2,
  });

  expect(response.status).toBe(401);

  expect(await getInventory()).toBe(5);

  expect(await getBookings()).toHaveLength(0);
});
});