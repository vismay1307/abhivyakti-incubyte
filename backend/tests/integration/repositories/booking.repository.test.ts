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
  BookingRepository,
  type CreateBookingData,
} from "../../../src/repositories/booking.repository.js";

describe("Booking Repository", () => {
  let database: ReturnType<typeof createDatabase>;
  let repository: BookingRepository;

  let userId: string;
  let anotherUserId: string;
  let eventId: string;

  const missingId =
    "550e8400-e29b-41d4-a716-446655440099";

  // Delete only fixtures belonging to this test suite.
  const cleanup = async () => {
    const testUsers = await database.db
      .select({ id: users.id })
      .from(users)
      .where(
        like(users.email, "booking-repo-test-%@example.com")
      );

    const userIds = testUsers.map((user) => user.id);

    // Delete bookings first because of foreign keys.
    if (userIds.length > 0) {
      await database.db
        .delete(bookings)
        .where(inArray(bookings.user_id, userIds));
    }

    await database.db
      .delete(events)
      .where(like(events.event_code, "BOOKING-REPO-TEST-%"));

    await database.db
      .delete(users)
      .where(
        like(users.email, "booking-repo-test-%@example.com")
      );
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

    repository = new BookingRepository(database.db);
  });

  beforeEach(async () => {
    await cleanup();

    // Create real users to satisfy foreign key constraints.
    const [user, anotherUser] = await database.db
      .insert(users)
      .values([
        {
          full_name: "Booking Test Customer",
          email: "booking-repo-test-user@example.com",
          password_hash: "test-password-hash",
          role: "customer",
        },
        {
          full_name: "Another Test Customer",
          email: "booking-repo-test-another@example.com",
          password_hash: "test-password-hash",
          role: "customer",
        },
      ])
      .returning();

    if (!user || !anotherUser) {
      throw new Error("Failed to create test users");
    }

    userId = user.id;
    anotherUserId = anotherUser.id;

    // Create a real event.
    const [event] = await database.db
      .insert(events)
      .values({
        event_code: "BOOKING-REPO-TEST-MUSIC",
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

  const createTestBooking = (
    overrides: Partial<CreateBookingData> = {}
  ) => {
    return repository.createBooking({
      user_id: userId,
      event_id: eventId,
      tickets: 2,
      total_price: "999.98",
      ...overrides,
    });
  };

  // ==========================================
  // 1. CREATE BOOKING
  // ==========================================

  describe("createBooking", () => {
    it("should create a booking successfully", async () => {
      const booking = await createTestBooking();

      expect(booking.id).toBeDefined();
      expect(booking.user_id).toBe(userId);
      expect(booking.event_id).toBe(eventId);
      expect(booking.tickets).toBe(2);
      expect(booking.total_price).toBe("999.98");
    });

    it("should default to confirmed status", async () => {
      const booking = await createTestBooking();

      expect(booking.status).toBe("confirmed");
    });

    it("should set booking date automatically", async () => {
      const booking = await createTestBooking();

      expect(booking.booking_date).toBeInstanceOf(Date);
    });

    it("should have a null cancellation date initially", async () => {
      const booking = await createTestBooking();

      expect(booking.cancelled_at).toBeNull();
    });

    it("should persist the booking in the database", async () => {
      const booking = await createTestBooking();

      const [storedBooking] = await database.db
        .select()
        .from(bookings)
        .where(eq(bookings.id, booking.id));

      expect(storedBooking).toEqual(booking);
    });

    it("should support a free event booking", async () => {
      const booking = await createTestBooking({
        total_price: "0.00",
      });

      expect(booking.total_price).toBe("0.00");
    });

    it("should preserve exact decimal prices", async () => {
      const booking = await createTestBooking({
        tickets: 3,
        total_price: "1499.97",
      });

      expect(booking.total_price).toBe("1499.97");
    });

    it.each([0, -1])(
      "should reject invalid ticket quantity: %s",
      async (tickets) => {
        await expect(
          createTestBooking({ tickets })
        ).rejects.toThrow();
      }
    );

    it("should reject a negative total price", async () => {
      await expect(
        createTestBooking({
          total_price: "-100.00",
        })
      ).rejects.toThrow();
    });

    it("should reject a nonexistent user", async () => {
      await expect(
        createTestBooking({
          user_id: missingId,
        })
      ).rejects.toThrow();
    });

    it("should reject a nonexistent event", async () => {
      await expect(
        createTestBooking({
          event_id: missingId,
        })
      ).rejects.toThrow();
    });

    it("should allow multiple bookings for the same event", async () => {
      const first = await createTestBooking();
      const second = await createTestBooking();

      expect(first.id).not.toBe(second.id);
    });
  });

  // ==========================================
  // 2. FIND BOOKING BY ID
  // ==========================================

  describe("findById", () => {
    it("should find an existing booking", async () => {
      const booking = await createTestBooking();

      const result = await repository.findById(booking.id);

      expect(result).toEqual(booking);
    });

    it("should return null for a nonexistent booking", async () => {
      const result = await repository.findById(missingId);

      expect(result).toBeNull();
    });
  });

  // ==========================================
  // 3. FIND BOOKINGS BY USER ID
  // ==========================================

  describe("findByUserId", () => {
    it("should return all bookings belonging to a user", async () => {
      const first = await createTestBooking();
      const second = await createTestBooking();

      const result = await repository.findByUserId(userId);

      expect(result).toHaveLength(2);

      expect(result.map((booking) => booking.id))
        .toEqual(
          expect.arrayContaining([first.id, second.id])
        );
    });

    it("should not return another user's bookings", async () => {
      const ownBooking = await createTestBooking();

      await createTestBooking({
        user_id: anotherUserId,
      });

      const result = await repository.findByUserId(userId);

      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe(ownBooking.id);
    });

    it("should return an empty array when user has no bookings", async () => {
      const result = await repository.findByUserId(userId);

      expect(result).toEqual([]);
    });

    it("should return bookings in newest-first order", async () => {
      const first = await createTestBooking();
      const second = await createTestBooking();

      // Set deterministic dates to avoid timing-based tests.
      await database.db
        .update(bookings)
        .set({
          booking_date: new Date("2026-12-01T10:00:00Z"),
        })
        .where(eq(bookings.id, first.id));

      await database.db
        .update(bookings)
        .set({
          booking_date: new Date("2026-12-02T10:00:00Z"),
        })
        .where(eq(bookings.id, second.id));

      const result = await repository.findByUserId(userId);

      expect(result.map((booking) => booking.id)).toEqual([
        second.id,
        first.id,
      ]);
    });

    it("should include cancelled bookings", async () => {
      const booking = await createTestBooking();

      await database.db
        .update(bookings)
        .set({
          status: "cancelled",
          cancelled_at: new Date(),
        })
        .where(eq(bookings.id, booking.id));

      const result = await repository.findByUserId(userId);

      expect(result).toHaveLength(1);
      expect(result[0]?.status).toBe("cancelled");
    });
  });

  // ==========================================
  // 4. FIND BOOKING BY ID AND USER ID
  // ==========================================

  describe("findByIdAndUserId", () => {
    it("should find a booking belonging to the user", async () => {
      const booking = await createTestBooking();

      const result = await repository.findByIdAndUserId(
        booking.id,
        userId
      );

      expect(result).toEqual(booking);
    });

    it("should return null for another user's booking", async () => {
      const booking = await createTestBooking();

      const result = await repository.findByIdAndUserId(
        booking.id,
        anotherUserId
      );

      expect(result).toBeNull();
    });

    it("should return null for a nonexistent booking", async () => {
      const result = await repository.findByIdAndUserId(
        missingId,
        userId
      );

      expect(result).toBeNull();
    });
  });

  // ==========================================
  // 5. MARK BOOKING AS CANCELLED
  // ==========================================

  describe("markAsCancelled", () => {
    it("should change booking status to cancelled", async () => {
      const booking = await createTestBooking();

      const result = await repository.markAsCancelled(
        booking.id
      );

      expect(result?.status).toBe("cancelled");
    });

    it("should set the cancellation date", async () => {
      const booking = await createTestBooking();

      const result = await repository.markAsCancelled(
        booking.id
      );

      expect(result?.cancelled_at).toBeInstanceOf(Date);
    });

    it("should persist the cancelled status", async () => {
      const booking = await createTestBooking();

      await repository.markAsCancelled(booking.id);

      const result = await repository.findById(booking.id);

      expect(result?.status).toBe("cancelled");
    });

    it("should preserve the original booking details", async () => {
      const booking = await createTestBooking();

      const result = await repository.markAsCancelled(
        booking.id
      );

      expect(result?.tickets).toBe(booking.tickets);
      expect(result?.total_price).toBe(booking.total_price);
      expect(result?.user_id).toBe(booking.user_id);
      expect(result?.event_id).toBe(booking.event_id);
      expect(result?.booking_date).toEqual(
        booking.booking_date
      );
    });

    it("should return null for a nonexistent booking", async () => {
      const result = await repository.markAsCancelled(
        missingId
      );

      expect(result).toBeNull();
    });

    it("should not cancel an already cancelled booking", async () => {
      const booking = await createTestBooking();

      const first = await repository.markAsCancelled(
        booking.id
      );

      const second = await repository.markAsCancelled(
        booking.id
      );

      expect(first?.status).toBe("cancelled");
      expect(second).toBeNull();
    });

    it("should allow only one concurrent cancellation update", async () => {
      const booking = await createTestBooking();

      const results = await Promise.all([
        repository.markAsCancelled(booking.id),
        repository.markAsCancelled(booking.id),
      ]);

      expect(results.filter(Boolean)).toHaveLength(1);

      const storedBooking = await repository.findById(
        booking.id
      );

      expect(storedBooking?.status).toBe("cancelled");
    });
  });
});