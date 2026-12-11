import {
  describe,
  expect,
  it,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";

import { eq, like, inArray } from "drizzle-orm";

import { env } from "../../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../../src/db/index.js";

import { users } from "../../../src/db/schema/users.js";
import { events } from "../../../src/db/schema/events.js";
import { bookings } from "../../../src/db/schema/bookings.js";

import {
  BookingService,
} from "../../../src/services/booking.service.js";

import {
  PostgresBookingTransactionManager,
} from "../../../src/repositories/booking.transaction.js";


describe("Booking Transactions", () => {
  let database: ReturnType<typeof createDatabase>;
  let service: BookingService;

  let userId: string;
  let anotherUserId: string;
  let eventId: string;


  const cleanup = async () => {
    const testUsers = await database.db
      .select({ id: users.id })
      .from(users)
      .where(
        like(users.email, "booking-tx-test-%@example.com")
      );

    const ids = testUsers.map((user) => user.id);

    if (ids.length > 0) {
      await database.db
        .delete(bookings)
        .where(inArray(bookings.user_id, ids));
    }

    await database.db
      .delete(events)
      .where(like(events.event_code, "BOOKING-TX-TEST-%"));

    await database.db
      .delete(users)
      .where(
        like(users.email, "booking-tx-test-%@example.com")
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

    const manager =
      new PostgresBookingTransactionManager(database.db);

    service = new BookingService(manager);
  });


  beforeEach(async () => {
    await cleanup();

    const [user, anotherUser] = await database.db
      .insert(users)
      .values([
        {
          full_name: "Booking Customer",
          email: "booking-tx-test-user@example.com",
          password_hash: "test-hash",
          role: "customer",
        },
        {
          full_name: "Another Customer",
          email: "booking-tx-test-another@example.com",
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

    const [event] = await database.db
      .insert(events)
      .values({
        event_code: "BOOKING-TX-TEST-MUSIC",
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


  const getEvent = async () => {
    const [event] = await database.db
      .select()
      .from(events)
      .where(eq(events.id, eventId));

    return event;
  };


  const getBookings = async () => {
    return database.db
      .select()
      .from(bookings)
      .where(eq(bookings.event_id, eventId));
  };


  it("should create a booking and deduct seats atomically", async () => {
    const result = await service.bookEvent(
      userId,
      eventId,
      { tickets: 2 }
    );

    expect(result.status).toBe("confirmed");
    expect(result.totalPrice).toBe("999.98");

    expect((await getEvent())?.available_seats).toBe(3);

    const records = await getBookings();

    expect(records).toHaveLength(1);
    expect(records[0]?.tickets).toBe(2);
  });


  it("should allow booking all available seats", async () => {
    await service.bookEvent(userId, eventId, {
      tickets: 5,
    });

    expect((await getEvent())?.available_seats).toBe(0);
  });


  it("should reject booking more than available seats", async () => {
    await expect(
      service.bookEvent(userId, eventId, { tickets: 6 })
    ).rejects.toMatchObject({
      code: "INSUFFICIENT_SEATS",
    });

    expect((await getEvent())?.available_seats).toBe(5);
    expect(await getBookings()).toHaveLength(0);
  });


  it("should reject a sold-out event without changing inventory", async () => {
    await service.bookEvent(userId, eventId, {
      tickets: 5,
    });

    await expect(
      service.bookEvent(
        anotherUserId,
        eventId,
        { tickets: 1 }
      )
    ).rejects.toMatchObject({
      code: "INSUFFICIENT_SEATS",
    });

    expect((await getEvent())?.available_seats).toBe(0);
    expect(await getBookings()).toHaveLength(1);
  });


  it("should prevent concurrent overbooking", async () => {
    const results = await Promise.allSettled([
      service.bookEvent(userId, eventId, { tickets: 4 }),

      service.bookEvent(
        anotherUserId,
        eventId,
        { tickets: 4 }
      ),
    ]);

    expect(
      results.filter((r) => r.status === "fulfilled")
    ).toHaveLength(1);

    const failures = results.filter(
      (r) => r.status === "rejected"
    );

    expect(failures).toHaveLength(1);

    expect(failures[0]?.reason).toMatchObject({
      code: "INSUFFICIENT_SEATS",
    });

    expect((await getEvent())?.available_seats).toBe(1);
    expect(await getBookings()).toHaveLength(1);
  });


  it("should allow concurrent bookings when enough seats exist", async () => {
    const results = await Promise.all([
      service.bookEvent(userId, eventId, { tickets: 2 }),

      service.bookEvent(
        anotherUserId,
        eventId,
        { tickets: 3 }
      ),
    ]);

    expect(results).toHaveLength(2);
    expect((await getEvent())?.available_seats).toBe(0);
    expect(await getBookings()).toHaveLength(2);
  });


  it("should handle ten concurrent requests for five seats", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () =>
        service.bookEvent(userId, eventId, {
          tickets: 1,
        })
      )
    );

    expect(
      results.filter((r) => r.status === "fulfilled")
    ).toHaveLength(5);

    const failures = results.filter(
      (r) => r.status === "rejected"
    );

    expect(failures).toHaveLength(5);

    for (const failure of failures) {
      expect(failure.reason).toMatchObject({
        code: "INSUFFICIENT_SEATS",
      });
    }

    expect((await getEvent())?.available_seats).toBe(0);
    expect(await getBookings()).toHaveLength(5);
  });


  it("should roll back seat deduction when booking insertion fails", async () => {
    const nonexistentUser =
      "550e8400-e29b-41d4-a716-446655440099";

    // Booking insertion will fail due to the user foreign key.
    await expect(
      service.bookEvent(
        nonexistentUser,
        eventId,
        { tickets: 2 }
      )
    ).rejects.toThrow();

    // Seat deduction must also be rolled back.
    expect((await getEvent())?.available_seats).toBe(5);
    expect(await getBookings()).toHaveLength(0);
  });


  it("should reject past events without changing inventory", async () => {
    await database.db
      .update(events)
      .set({
        event_date: new Date("2000-01-01T10:00:00Z"),
      })
      .where(eq(events.id, eventId));

    await expect(
      service.bookEvent(userId, eventId, { tickets: 2 })
    ).rejects.toMatchObject({
      code: "EVENT_ALREADY_STARTED",
    });

    expect((await getEvent())?.available_seats).toBe(5);
    expect(await getBookings()).toHaveLength(0);
  });


  it("should preserve the original booking price after event price changes", async () => {
    await service.bookEvent(userId, eventId, {
      tickets: 2,
    });

    await database.db
      .update(events)
      .set({
        ticket_price: "999.99",
      })
      .where(eq(events.id, eventId));

    const records = await getBookings();

    expect(records[0]?.total_price).toBe("999.98");
  });
});