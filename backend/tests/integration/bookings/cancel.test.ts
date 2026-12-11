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

describe("POST /api/bookings/:id/cancel", () => {
  let database: ReturnType<typeof createDatabase>;
  let app: ReturnType<typeof createApp>;

  let userId: string;
  let eventId: string;
  let bookingId: string;

  let customerToken: string;
  let anotherCustomerToken: string;

  const cleanup = async () => {
    const testUsers = await database.db
      .select({ id: users.id })
      .from(users)
      .where(
        like(users.email, "cancel-api-test-%@example.com")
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
        like(events.event_code, "CANCEL-API-TEST-%")
      );

    await database.db
      .delete(users)
      .where(
        like(users.email, "cancel-api-test-%@example.com")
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
          full_name: "Cancellation Customer",
          email: "cancel-api-test-user@example.com",
          password_hash: "test-hash",
          role: "customer",
        },
        {
          full_name: "Another Customer",
          email: "cancel-api-test-another@example.com",
          password_hash: "test-hash",
          role: "customer",
        },
      ])
      .returning();

    if (!user || !anotherUser) {
      throw new Error("Failed to create users");
    }

    userId = user.id;

    customerToken = generateToken({
      userId,
      role: "customer",
    });

    anotherCustomerToken = generateToken({
      userId: anotherUser.id,
      role: "customer",
    });

    const [event] = await database.db
      .insert(events)
      .values({
        event_code: "CANCEL-API-TEST-MUSIC",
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

    // Create booking using the actual booking API.
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ tickets: 2 });

    if (response.status !== 201) {
      throw new Error("Failed to create test booking");
    }

    bookingId = response.body.data.id;
  });

  afterAll(async () => {
    if (!database) return;

    try {
      await cleanup();
    } finally {
      await closeDatabase(database.pool);
    }
  });

  const cancelBooking = (
    id = bookingId,
    token = customerToken
  ) => {
    return request(app)
      .post(`/api/bookings/${id}/cancel`)
      .set("Authorization", `Bearer ${token}`);
  };

  const getInventory = async () => {
    const [event] = await database.db
      .select()
      .from(events)
      .where(eq(events.id, eventId));

    return event?.available_seats;
  };

  const getBooking = async () => {
    const [booking] = await database.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId));

    return booking;
  };

  it("should cancel a booking successfully", async () => {
    const response = await cancelBooking();

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      success: true,
      message: "Booking cancelled successfully",
      data: {
        id: bookingId,
        userId,
        eventId,
        status: "cancelled",
        tickets: 2,
        totalPrice: "999.98",
      },
    });

    expect(response.body.data.cancelledAt)
      .not.toBeNull();
  });

  it("should restore booked seats", async () => {
    expect(await getInventory()).toBe(3);

    await cancelBooking();

    expect(await getInventory()).toBe(5);
  });

  it("should persist cancelled status without deleting booking", async () => {
    await cancelBooking();

    const booking = await getBooking();

    expect(booking?.status).toBe("cancelled");

    expect(booking?.cancelled_at)
      .toBeInstanceOf(Date);
  });

  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`);

    expect(response.status).toBe(401);
    expect(await getInventory()).toBe(3);
  });

  it("should reject invalid tokens", async () => {
    const response = await cancelBooking(
      bookingId,
      "invalid-token"
    );

    expect(response.status).toBe(401);
  });

  it("should reject invalid booking IDs", async () => {
    const response = await cancelBooking("invalid-id");

    expect(response.status).toBe(400);
  });

  it("should return 404 for nonexistent bookings", async () => {
    const response = await cancelBooking(
      "550e8400-e29b-41d4-a716-446655440099"
    );

    expect(response.status).toBe(404);
  });

  it("should reject cancellation by another user", async () => {
    const response = await cancelBooking(
      bookingId,
      anotherCustomerToken
    );

    expect(response.status).toBe(403);
    expect(await getInventory()).toBe(3);

    expect((await getBooking())?.status)
      .toBe("confirmed");
  });

  it("should reject already cancelled bookings", async () => {
    await cancelBooking();

    const response = await cancelBooking();

    expect(response.status).toBe(409);

    expect(response.body.error.code)
      .toBe("BOOKING_ALREADY_CANCELLED");

    expect(await getInventory()).toBe(5);
  });

  it("should reject cancellation after event start", async () => {
    await database.db
      .update(events)
      .set({
        event_date: new Date("2000-01-01T10:00:00Z"),
      })
      .where(eq(events.id, eventId));

    const response = await cancelBooking();

    expect(response.status).toBe(400);

    expect(response.body.error.code)
      .toBe("EVENT_ALREADY_STARTED");

    expect(await getInventory()).toBe(3);
  });

  it("should prevent concurrent duplicate cancellation", async () => {
    const responses = await Promise.all([
      cancelBooking(),
      cancelBooking(),
    ]);

    expect(
      responses.map((response) => response.status).sort()
    ).toEqual([200, 409]);

    expect(await getInventory()).toBe(5);
  });

  it("should display cancelled status in my bookings", async () => {
    await cancelBooking();

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: bookingId,
          status: "cancelled",
        }),
      ])
    );
  });
});