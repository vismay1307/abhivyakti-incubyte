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

import {
  CancellationService,
} from "../../../src/services/cancellation.service.js";

import {
  PostgresCancellationTransactionManager,
} from "../../../src/repositories/cancellation.transaction.js";

describe("Cancellation Transactions", () => {
  let database: ReturnType<typeof createDatabase>;

  let bookingService: BookingService;
  let cancellationService: CancellationService;

  let userId: string;
  let anotherUserId: string;
  let eventId: string;
  let bookingId: string;

  const cleanup = async () => {
    const testUsers = await database.db
      .select({ id: users.id })
      .from(users)
      .where(
        like(users.email, "cancel-tx-test-%@example.com")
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
        like(events.event_code, "CANCEL-TX-TEST-%")
      );

    await database.db
      .delete(users)
      .where(
        like(users.email, "cancel-tx-test-%@example.com")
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

    bookingService = new BookingService(
      new PostgresBookingTransactionManager(database.db)
    );

    cancellationService = new CancellationService(
      new PostgresCancellationTransactionManager(
        database.db
      )
    );
  });

  beforeEach(async () => {
    await cleanup();

    const [user, anotherUser] = await database.db
      .insert(users)
      .values([
        {
          full_name: "Cancellation Customer",
          email: "cancel-tx-test-user@example.com",
          password_hash: "test-hash",
          role: "customer",
        },
        {
          full_name: "Another Customer",
          email: "cancel-tx-test-another@example.com",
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
        event_code: "CANCEL-TX-TEST-MUSIC",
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

    // Use actual booking service to deduct seats.
    const booking = await bookingService.bookEvent(
      userId,
      eventId,
      { tickets: 2 }
    );

    bookingId = booking.id;
  });

  afterAll(async () => {
    if (!database) return;

    try {
      await cleanup();
    } finally {
      await closeDatabase(database.pool);
    }
  });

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

  it("should cancel booking and restore seats atomically", async () => {
    expect(await getInventory()).toBe(3);

    const result = await cancellationService.cancelBooking(
      userId,
      bookingId
    );

    expect(result.status).toBe("cancelled");
    expect(await getInventory()).toBe(5);
    expect((await getBooking())?.status).toBe("cancelled");
  });

  it("should preserve original booking information", async () => {
    const original = await getBooking();

    await cancellationService.cancelBooking(
      userId,
      bookingId
    );

    const cancelled = await getBooking();

    expect(cancelled?.tickets).toBe(original?.tickets);

    expect(cancelled?.total_price)
      .toBe(original?.total_price);

    expect(cancelled?.booking_date)
      .toEqual(original?.booking_date);

    expect(cancelled?.cancelled_at)
      .toBeInstanceOf(Date);
  });

  it("should reject cancellation by another user", async () => {
    await expect(
      cancellationService.cancelBooking(
        anotherUserId,
        bookingId
      )
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    expect(await getInventory()).toBe(3);

    expect((await getBooking())?.status)
      .toBe("confirmed");
  });

  it("should reject cancellation after event start", async () => {
    await database.db
      .update(events)
      .set({
        event_date: new Date("2000-01-01T10:00:00Z"),
      })
      .where(eq(events.id, eventId));

    await expect(
      cancellationService.cancelBooking(
        userId,
        bookingId
      )
    ).rejects.toMatchObject({
      code: "EVENT_ALREADY_STARTED",
    });

    expect(await getInventory()).toBe(3);

    expect((await getBooking())?.status)
      .toBe("confirmed");
  });

  it("should prevent duplicate cancellation", async () => {
    await cancellationService.cancelBooking(
      userId,
      bookingId
    );

    await expect(
      cancellationService.cancelBooking(
        userId,
        bookingId
      )
    ).rejects.toMatchObject({
      code: "BOOKING_ALREADY_CANCELLED",
    });

    expect(await getInventory()).toBe(5);
  });

  it("should prevent concurrent duplicate cancellation", async () => {
    const results = await Promise.allSettled([
      cancellationService.cancelBooking(
        userId,
        bookingId
      ),

      cancellationService.cancelBooking(
        userId,
        bookingId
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
      code: "BOOKING_ALREADY_CANCELLED",
    });

    expect(await getInventory()).toBe(5);
  });

  it("should roll back cancellation if seat restoration exceeds integer limit", async () => {
    await database.db
      .update(events)
      .set({
        available_seats: 2147483647,
      })
      .where(eq(events.id, eventId));

    await expect(
      cancellationService.cancelBooking(
        userId,
        bookingId
      )
    ).rejects.toMatchObject({
      code: "SEAT_RESTORATION_FAILED",
    });

    expect(await getInventory()).toBe(2147483647);

    expect((await getBooking())?.status)
      .toBe("confirmed");

    expect((await getBooking())?.cancelled_at)
      .toBeNull();
  });

  it("should allow restored seats to be booked again", async () => {
    await cancellationService.cancelBooking(
      userId,
      bookingId
    );

    const result = await bookingService.bookEvent(
      anotherUserId,
      eventId,
      { tickets: 5 }
    );

    expect(result.status).toBe("confirmed");
    expect(await getInventory()).toBe(0);
  });

  it("should maintain inventory during concurrent booking and cancellation", async () => {
    await Promise.all([
      cancellationService.cancelBooking(
        userId,
        bookingId
      ),

      bookingService.bookEvent(
        anotherUserId,
        eventId,
        { tickets: 3 }
      ),
    ]);

    expect(await getInventory()).toBe(2);

    expect((await getBooking())?.status)
      .toBe("cancelled");
  });
});