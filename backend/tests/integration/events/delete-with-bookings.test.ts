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

describe("Delete Event With Bookings", () => {
  let database: ReturnType<typeof createDatabase>;
  let app: ReturnType<typeof createApp>;

  let eventId: string;
  let userId: string;

  const adminToken = generateToken({
    userId: "550e8400-e29b-41d4-a716-446655440000",
    role: "admin",
  });

  const cleanup = async () => {
    const testUsers = await database.db
      .select({ id: users.id })
      .from(users)
      .where(
        like(users.email, "delete-booking-test-%@example.com")
      );

    const ids = testUsers.map((user) => user.id);

    if (ids.length > 0) {
      await database.db
        .delete(bookings)
        .where(inArray(bookings.user_id, ids));
    }

    await database.db
      .delete(events)
      .where(
        like(events.event_code, "DELETE-BOOKING-TEST-%")
      );

    await database.db
      .delete(users)
      .where(
        like(users.email, "delete-booking-test-%@example.com")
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
        full_name: "Test Customer",
        email: "delete-booking-test-user@example.com",
        password_hash: "test-hash",
        role: "customer",
      })
      .returning();

    if (!user) {
      throw new Error("Failed to create user");
    }

    userId = user.id;

    const [event] = await database.db
      .insert(events)
      .values({
        event_code: "DELETE-BOOKING-TEST-MUSIC",
        name: "Music Festival",
        venue: "Ahmedabad",
        category: "Music",
        event_date: new Date("2099-06-15T12:00:00Z"),
        ticket_price: "499.99",
        available_seats: 5,
      })
      .returning();

    if (!event) {
      throw new Error("Failed to create event");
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

  const deleteEvent = () => {
    return request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);
  };

  const createBooking = async (
    status: "confirmed" | "cancelled"
  ) => {
    await database.db.insert(bookings).values({
      user_id: userId,
      event_id: eventId,
      tickets: 2,
      total_price: "999.98",
      status,
      cancelled_at:
        status === "cancelled" ? new Date() : null,
    });
  };

  it("should allow deleting an event without bookings", async () => {
    const response = await deleteEvent();

    expect(response.status).toBe(200);
  });

  it("should reject deleting an event with confirmed bookings", async () => {
    await createBooking("confirmed");

    const response = await deleteEvent();

    expect(response.status).toBe(409);

    expect(response.body.error.code).toBe(
      "EVENT_HAS_BOOKINGS"
    );
  });

  it("should preserve events with cancelled booking history", async () => {
    await createBooking("cancelled");

    const response = await deleteEvent();

    expect(response.status).toBe(409);

    expect(response.body.error.code).toBe(
      "EVENT_HAS_BOOKINGS"
    );
  });

  it("should preserve event and booking records after failed deletion", async () => {
    await createBooking("confirmed");

    await deleteEvent();

    const storedEvents = await database.db
      .select()
      .from(events)
      .where(eq(events.id, eventId));

    const storedBookings = await database.db
      .select()
      .from(bookings)
      .where(eq(bookings.event_id, eventId));

    expect(storedEvents).toHaveLength(1);
    expect(storedBookings).toHaveLength(1);
  });
});