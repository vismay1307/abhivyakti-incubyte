import {
  describe,
  expect,
  it,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";

import request from "supertest";
import { like, inArray } from "drizzle-orm";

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

describe("GET /api/bookings/me", () => {
  let database: ReturnType<typeof createDatabase>;
  let app: ReturnType<typeof createApp>;

  let userId: string;
  let anotherUserId: string;
  let eventId: string;
  let customerToken: string;

  const cleanup = async () => {
    const testUsers = await database.db
      .select({ id: users.id })
      .from(users)
      .where(
        like(users.email, "my-bookings-test-%@example.com")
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
        like(events.event_code, "MY-BOOKINGS-TEST-%")
      );

    await database.db
      .delete(users)
      .where(
        like(users.email, "my-bookings-test-%@example.com")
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

    const [user, anotherUser] = await database.db
      .insert(users)
      .values([
        {
          full_name: "Booking Customer",
          email: "my-bookings-test-user@example.com",
          password_hash: "test-hash",
          role: "customer",
        },
        {
          full_name: "Another Customer",
          email: "my-bookings-test-another@example.com",
          password_hash: "test-hash",
          role: "customer",
        },
      ])
      .returning();

    if (!user || !anotherUser) {
      throw new Error("Failed to create test users");
    }

    userId = user.id;
    anotherUserId = anotherUser.id;

    customerToken = generateToken({
      userId,
      role: "customer",
    });

    const [event] = await database.db
      .insert(events)
      .values({
        event_code: "MY-BOOKINGS-TEST-MUSIC",
        name: "Music Festival",
        venue: "Ahmedabad",
        category: "Music",
        event_date: new Date("2099-06-15T12:00:00Z"),
        ticket_price: "499.99",
        available_seats: 100,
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

  const createTestBooking = async (
    ownerId = userId,
    status: "confirmed" | "cancelled" = "confirmed",
    bookingDate = new Date()
  ) => {
    const [booking] = await database.db
      .insert(bookings)
      .values({
        user_id: ownerId,
        event_id: eventId,
        tickets: 2,
        total_price: "999.98",
        status,
        booking_date: bookingDate,
        cancelled_at:
          status === "cancelled" ? new Date() : null,
      })
      .returning();

    if (!booking) {
      throw new Error("Failed to create booking");
    }

    return booking;
  };

  const getMyBookings = () => {
    return request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${customerToken}`);
  };

  it("should return an empty array when user has no bookings", async () => {
    const response = await getMyBookings();

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      data: [],
    });
  });

  it("should return the authenticated user's bookings", async () => {
    const booking = await createTestBooking();

    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0]).toMatchObject({
      id: booking.id,
      userId,
      eventId,
      tickets: 2,
      totalPrice: "999.98",
      status: "confirmed",
    });
  });

  it("should include event details", async () => {
    await createTestBooking();

    const response = await getMyBookings();

    expect(response.body.data[0].event).toMatchObject({
      id: eventId,
      name: "Music Festival",
      venue: "Ahmedabad",
      category: "Music",
      eventDate: "2099-06-15T12:00:00.000Z",
    });
  });

  it("should not expose another user's bookings", async () => {
    const ownBooking = await createTestBooking();

    await createTestBooking(anotherUserId);

    const response = await getMyBookings();

    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0].id).toBe(
      ownBooking.id
    );
  });

  it("should include confirmed and cancelled bookings", async () => {
    await createTestBooking(userId, "confirmed");

    await createTestBooking(userId, "cancelled");

    const response = await getMyBookings();

    expect(response.body.data).toHaveLength(2);

    expect(
      response.body.data.map(
        (booking: { status: string }) => booking.status
      )
    ).toEqual(
      expect.arrayContaining(["confirmed", "cancelled"])
    );
  });

  it("should return newest bookings first", async () => {
    const first = await createTestBooking(
      userId,
      "confirmed",
      new Date("2026-12-01T10:00:00Z")
    );

    const second = await createTestBooking(
      userId,
      "confirmed",
      new Date("2026-12-02T10:00:00Z")
    );

    const response = await getMyBookings();

    expect(
      response.body.data.map(
        (booking: { id: string }) => booking.id
      )
    ).toEqual([second.id, first.id]);
  });

  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/bookings/me");

    expect(response.status).toBe(401);
  });

  it("should reject invalid tokens", async () => {
    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });
});