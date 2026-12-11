import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";

import { like } from "drizzle-orm";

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

describe("Event Repository", () => {
  let database: ReturnType<typeof createDatabase>;
  let repository: EventRepository;

  const missingId =
    "550e8400-e29b-41d4-a716-446655440000";

  const validEvent: CreateEventData = {
    event_code: "REPO-TEST-MUSIC",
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
  });

  const cleanup = async () => {
    await database.db
      .delete(events)
      .where(like(events.event_code, "REPO-TEST-%"));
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

  // ========================================
  // CREATE EVENT
  // ========================================

  describe("createEvent", () => {
    it("should create and return an event", async () => {
      const event = await repository.createEvent(validEvent);

      expect(event).toMatchObject(validEvent);
      expect(event.id).toBeDefined();
      expect(event.created_at).toBeInstanceOf(Date);
      expect(event.updated_at).toBeInstanceOf(Date);
    });

    it("should persist the event in PostgreSQL", async () => {
      const event = await repository.createEvent(validEvent);

      const records = await database.db
        .select()
        .from(events)
        .where(like(events.event_code, "REPO-TEST-%"));

      expect(records).toHaveLength(1);
      expect(records[0]?.id).toBe(event.id);
    });

    it("should reject duplicate event codes", async () => {
      await repository.createEvent(validEvent);

      await expect(
        repository.createEvent(validEvent)
      ).rejects.toThrow();
    });

    it("should reject negative ticket price at database level", async () => {
      await expect(
        repository.createEvent({
          ...validEvent,
          ticket_price: "-100.00",
        })
      ).rejects.toThrow();
    });

    it("should reject negative seats at database level", async () => {
      await expect(
        repository.createEvent({
          ...validEvent,
          available_seats: -1,
        })
      ).rejects.toThrow();
    });

    it("should allow zero available seats", async () => {
      const event = await repository.createEvent({
        ...validEvent,
        available_seats: 0,
      });

      expect(event.available_seats).toBe(0);
    });

    it("should prevent concurrent duplicate event creation", async () => {
      const results = await Promise.allSettled([
        repository.createEvent(validEvent),
        repository.createEvent(validEvent),
      ]);

      expect(
        results.filter(
          (result) => result.status === "fulfilled"
        )
      ).toHaveLength(1);

      expect(
        results.filter(
          (result) => result.status === "rejected"
        )
      ).toHaveLength(1);
    });
  });

  // ========================================
  // FIND BY ID
  // ========================================

  describe("findById", () => {
    it("should find an existing event", async () => {
      const created = await repository.createEvent(validEvent);

      const event = await repository.findById(created.id);

      expect(event).toEqual(created);
    });

    it("should return null for missing event", async () => {
      expect(
        await repository.findById(missingId)
      ).toBeNull();
    });
  });

  // ========================================
  // FIND BY EVENT CODE
  // ========================================

  describe("findByEventCode", () => {
    it("should find an event using its unique code", async () => {
      const created = await repository.createEvent(validEvent);

      const event = await repository.findByEventCode(
        validEvent.event_code
      );

      expect(event?.id).toBe(created.id);
    });

    it("should return null for unknown event code", async () => {
      expect(
        await repository.findByEventCode("REPO-TEST-MISSING")
      ).toBeNull();
    });
  });

  // ========================================
  // UPCOMING EVENTS
  // ========================================

  describe("findUpcomingEvents", () => {
    it("should return upcoming events in ascending date order", async () => {
      const later = await repository.createEvent({
        ...validEvent,
        event_code: "REPO-TEST-LATER",
        event_date: new Date("2099-12-01T10:00:00Z"),
      });

      const earlier = await repository.createEvent({
        ...validEvent,
        event_code: "REPO-TEST-EARLIER",
        event_date: new Date("2099-01-01T10:00:00Z"),
      });

      const results = await repository.findUpcomingEvents();

      const testEvents = results.filter(
        (event) => event.event_code.startsWith("REPO-TEST-")
      );

      expect(testEvents.map((event) => event.id)).toEqual([
        earlier.id,
        later.id,
      ]);
    });

    it("should exclude past events", async () => {
      const past = await repository.createEvent({
        ...validEvent,
        event_date: new Date("2000-01-01T10:00:00Z"),
      });

      const results = await repository.findUpcomingEvents();

      expect(
        results.some((event) => event.id === past.id)
      ).toBe(false);
    });

    it("should include sold-out upcoming events", async () => {
      const event = await repository.createEvent({
        ...validEvent,
        available_seats: 0,
      });

      const results = await repository.findUpcomingEvents();

      expect(
        results.some((item) => item.id === event.id)
      ).toBe(true);
    });
  });

  // ========================================
  // UPDATE EVENT
  // ========================================

  describe("updateEvent", () => {
    it("should update event details", async () => {
      const created = await repository.createEvent(validEvent);

      const updated = await repository.updateEvent(
        created.id,
        {
          name: "Updated Music Festival",
          ticket_price: "599.00",
        }
      );

      expect(updated?.name).toBe("Updated Music Festival");
      expect(updated?.ticket_price).toBe("599.00");
      expect(updated?.venue).toBe(validEvent.venue);
    });

    it("should update the updated_at timestamp", async () => {
      const created = await repository.createEvent(validEvent);

      const updated = await repository.updateEvent(
        created.id,
        {
          name: "Updated Event",
        }
      );

      expect(
        updated!.updated_at.getTime()
      ).toBeGreaterThanOrEqual(
        created.updated_at.getTime()
      );
    });

    it("should return null when updating a missing event", async () => {
      const result = await repository.updateEvent(
        missingId,
        {
          name: "Missing Event",
        }
      );

      expect(result).toBeNull();
    });

    it("should reject duplicate event code on update", async () => {
      await repository.createEvent(validEvent);

      const second = await repository.createEvent({
        ...validEvent,
        event_code: "REPO-TEST-SECOND",
      });

      await expect(
        repository.updateEvent(second.id, {
          event_code: validEvent.event_code,
        })
      ).rejects.toThrow();
    });

    it("should allow retaining the same event code", async () => {
      const created = await repository.createEvent(validEvent);

      const updated = await repository.updateEvent(
        created.id,
        {
          event_code: validEvent.event_code,
        }
      );

      expect(updated?.event_code).toBe(validEvent.event_code);
    });
  });

  // ========================================
  // DELETE EVENT
  // ========================================

  describe("deleteEvent", () => {
    it("should delete an existing event", async () => {
      const created = await repository.createEvent(validEvent);

      expect(
        await repository.deleteEvent(created.id)
      ).toBe(true);

      expect(
        await repository.findById(created.id)
      ).toBeNull();
    });

    it("should return false for missing event", async () => {
      expect(
        await repository.deleteEvent(missingId)
      ).toBe(false);
    });
  });

  // ========================================
  // SEARCH EVENTS
  // ========================================

  describe("searchEvents", () => {
    it("should search by name case-insensitively", async () => {
      const created = await repository.createEvent(validEvent);

      const results = await repository.searchEvents({
        name: "mUsIc",
      });

      expect(
        results.some((event) => event.id === created.id)
      ).toBe(true);
    });

    it("should filter by venue", async () => {
      const created = await repository.createEvent(validEvent);

      const results = await repository.searchEvents({
        venue: "ahmedabad",
      });

      expect(
        results.some((event) => event.id === created.id)
      ).toBe(true);
    });

    it("should filter by category", async () => {
      const created = await repository.createEvent(validEvent);

      const results = await repository.searchEvents({
        category: "music",
      });

      expect(
        results.some((event) => event.id === created.id)
      ).toBe(true);
    });

    it("should filter by price range", async () => {
      const created = await repository.createEvent(validEvent);

      const results = await repository.searchEvents({
        minPrice: 400,
        maxPrice: 500,
      });

      expect(
        results.some((event) => event.id === created.id)
      ).toBe(true);
    });

    it("should include exact price boundaries", async () => {
      const created = await repository.createEvent(validEvent);

      const results = await repository.searchEvents({
        minPrice: 499.99,
        maxPrice: 499.99,
      });

      expect(
        results.some((event) => event.id === created.id)
      ).toBe(true);
    });

    it("should filter by date range", async () => {
      const created = await repository.createEvent(validEvent);

      const results = await repository.searchEvents({
        startDate: "2099-06-01",
        endDate: "2099-06-30",
      });

      expect(
        results.some((event) => event.id === created.id)
      ).toBe(true);
    });

    it("should include events on the end date", async () => {
      const created = await repository.createEvent(validEvent);

      const results = await repository.searchEvents({
        startDate: "2099-06-15",
        endDate: "2099-06-15",
      });

      expect(
        results.some((event) => event.id === created.id)
      ).toBe(true);
    });

    it("should combine multiple filters using AND", async () => {
      const matching = await repository.createEvent(validEvent);

      const nonMatching = await repository.createEvent({
        ...validEvent,
        event_code: "REPO-TEST-OTHER",
        venue: "Surat",
      });

      const results = await repository.searchEvents({
        name: "Music",
        venue: "Ahmedabad",
        category: "Music",
        minPrice: 400,
        maxPrice: 600,
      });

      expect(
        results.some((event) => event.id === matching.id)
      ).toBe(true);

      expect(
        results.some((event) => event.id === nonMatching.id)
      ).toBe(false);
    });

    it("should exclude past events from search", async () => {
      const past = await repository.createEvent({
        ...validEvent,
        event_date: new Date("2000-01-01T10:00:00Z"),
      });

      const results = await repository.searchEvents({
        name: "Music",
      });

      expect(
        results.some((event) => event.id === past.id)
      ).toBe(false);
    });

    it("should return empty results for unmatched filters", async () => {
      const results = await repository.searchEvents({
        name: "NONEXISTENT-EVENT-REPO-TEST-XYZ",
      });

      expect(results).toEqual([]);
    });

    it("should treat wildcard characters as literal text", async () => {
      const created = await repository.createEvent(validEvent);

      const results = await repository.searchEvents({
        name: "%",
      });

      expect(
        results.some((event) => event.id === created.id)
      ).toBe(false);
    });
  });

  // ========================================
  // ADD SEATS
  // ========================================

  describe("addSeats", () => {
    it("should increase available seats", async () => {
      const created = await repository.createEvent(validEvent);

      const updated = await repository.addSeats(
        created.id,
        50
      );

      expect(updated?.available_seats).toBe(150);
    });

    it("should add seats to a sold-out event", async () => {
      const created = await repository.createEvent({
        ...validEvent,
        available_seats: 0,
      });

      const updated = await repository.addSeats(
        created.id,
        20
      );

      expect(updated?.available_seats).toBe(20);
    });

    it("should return null for missing event", async () => {
      expect(
        await repository.addSeats(missingId, 50)
      ).toBeNull();
    });

    it("should handle concurrent seat additions atomically", async () => {
      const created = await repository.createEvent(validEvent);

      await Promise.all([
        repository.addSeats(created.id, 20),
        repository.addSeats(created.id, 30),
        repository.addSeats(created.id, 50),
      ]);

      const updated = await repository.findById(created.id);

      expect(updated?.available_seats).toBe(200);
    });

    it("should prevent integer overflow", async () => {
      const created = await repository.createEvent({
        ...validEvent,
        available_seats: 2147483647,
      });

      await expect(
        repository.addSeats(created.id, 1)
      ).rejects.toThrow();

      const unchanged = await repository.findById(created.id);

      expect(unchanged?.available_seats).toBe(2147483647);
    });
  });
});