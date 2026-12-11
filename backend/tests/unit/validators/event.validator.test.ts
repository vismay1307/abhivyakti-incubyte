import { describe, it, expect } from "vitest";

import {
  createEventSchema,
  updateEventSchema,
  eventIdSchema,
  searchEventSchema,
  addSeatsSchema,
} from "../../../src/validators/event.validators.js";

const validEvent = {
  eventCode: "MUSIC2027",
  name: "Music Festival",
  venue: "Ahmedabad",
  category: "Music",
  eventDate: "2099-02-15T18:00:00+05:30",
  ticketPrice: 499.99,
  availableSeats: 100,
};

// ==========================================
// CREATE EVENT VALIDATION
// ==========================================

describe("Create Event Validation", () => {
  it("should accept valid event data", () => {
    expect(
      createEventSchema.safeParse(validEvent).success
    ).toBe(true);
  });

  it.each(Object.keys(validEvent))(
    "should reject missing field: %s",
    (field) => {
      const input: Record<string, unknown> = {
        ...validEvent,
      };

      delete input[field];

      expect(
        createEventSchema.safeParse(input).success
      ).toBe(false);
    }
  );

  it("should normalize event code to uppercase", () => {
    const result = createEventSchema.parse({
      ...validEvent,
      eventCode: "  music2027  ",
    });

    expect(result.eventCode).toBe("MUSIC2027");
  });

  it("should trim event text fields", () => {
    const result = createEventSchema.parse({
      ...validEvent,
      name: "  Music Festival  ",
      venue: "  Ahmedabad  ",
      category: "  Music  ",
    });

    expect(result.name).toBe("Music Festival");
    expect(result.venue).toBe("Ahmedabad");
    expect(result.category).toBe("Music");
  });

  it.each(["eventCode", "name", "venue", "category"])(
    "should reject whitespace-only field: %s",
    (field) => {
      expect(
        createEventSchema.safeParse({
          ...validEvent,
          [field]: "   ",
        }).success
      ).toBe(false);
    }
  );

  it("should reject event code longer than 50 characters", () => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        eventCode: "A".repeat(51),
      }).success
    ).toBe(false);
  });

  it.each(["name", "venue"])(
    "should reject oversized %s",
    (field) => {
      expect(
        createEventSchema.safeParse({
          ...validEvent,
          [field]: "A".repeat(256),
        }).success
      ).toBe(false);
    }
  );

  it("should reject oversized category", () => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        category: "A".repeat(101),
      }).success
    ).toBe(false);
  });

  it.each([
    "invalid-date",
    "2099-02-30T10:00:00Z",
    "2099-02-15",
    "2099-02-15T10:00:00",
  ])("should reject invalid event date: %s", (eventDate) => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        eventDate,
      }).success
    ).toBe(false);
  });

  it("should accept UTC event date", () => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        eventDate: "2099-02-15T12:30:00Z",
      }).success
    ).toBe(true);
  });

  it.each([
    -1,
    10.123,
    "499",
    null,
    Infinity,
    10000000000,
  ])("should reject invalid ticket price: %s", (ticketPrice) => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        ticketPrice,
      }).success
    ).toBe(false);
  });

  it.each([0, 499, 499.99, 0.29])(
    "should accept valid ticket price: %s",
    (ticketPrice) => {
      expect(
        createEventSchema.safeParse({
          ...validEvent,
          ticketPrice,
        }).success
      ).toBe(true);
    }
  );

  it.each([
    -1,
    1.5,
    "100",
    null,
    2147483648,
  ])("should reject invalid seat count: %s", (availableSeats) => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        availableSeats,
      }).success
    ).toBe(false);
  });

  it("should allow zero available seats", () => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        availableSeats: 0,
      }).success
    ).toBe(true);
  });

  it("should reject unknown fields", () => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        role: "admin",
      }).success
    ).toBe(false);
  });
});

// ==========================================
// UPDATE EVENT VALIDATION
// ==========================================

describe("Update Event Validation", () => {
  it("should accept partial event updates", () => {
    expect(
      updateEventSchema.safeParse({
        name: "Updated Music Festival",
      }).success
    ).toBe(true);
  });

  it("should accept complete event updates", () => {
    expect(
      updateEventSchema.safeParse(validEvent).success
    ).toBe(true);
  });

  it("should reject empty update body", () => {
    expect(
      updateEventSchema.safeParse({}).success
    ).toBe(false);
  });

  it("should reject negative ticket price", () => {
    expect(
      updateEventSchema.safeParse({
        ticketPrice: -100,
      }).success
    ).toBe(false);
  });

  it("should normalize updated event code", () => {
    const result = updateEventSchema.parse({
      eventCode: " new2027 ",
    });

    expect(result.eventCode).toBe("NEW2027");
  });

  it("should reject unknown fields", () => {
    expect(
      updateEventSchema.safeParse({
        id: "new-id",
      }).success
    ).toBe(false);
  });
});

// ==========================================
// EVENT ID VALIDATION
// ==========================================

describe("Event ID Validation", () => {
  it("should accept a valid UUID", () => {
    expect(
      eventIdSchema.safeParse(
        "550e8400-e29b-41d4-a716-446655440000"
      ).success
    ).toBe(true);
  });

  it.each(["", "123", "invalid-id"])(
    "should reject invalid UUID: %s",
    (id) => {
      expect(
        eventIdSchema.safeParse(id).success
      ).toBe(false);
    }
  );
});

// ==========================================
// SEARCH EVENT VALIDATION
// ==========================================

describe("Search Event Validation", () => {
  it("should accept empty search filters", () => {
    expect(
      searchEventSchema.safeParse({}).success
    ).toBe(true);
  });

  it("should accept text filters", () => {
    const result = searchEventSchema.parse({
      name: " Music ",
      venue: "Ahmedabad",
      category: "Concert",
    });

    expect(result.name).toBe("Music");
    expect(result.venue).toBe("Ahmedabad");
    expect(result.category).toBe("Concert");
  });

  it("should convert price query strings to numbers", () => {
    const result = searchEventSchema.parse({
      minPrice: "100",
      maxPrice: "500",
    });

    expect(result.minPrice).toBe(100);
    expect(result.maxPrice).toBe(500);
  });

  it("should accept a valid date range", () => {
    expect(
      searchEventSchema.safeParse({
        startDate: "2099-01-01",
        endDate: "2099-12-31",
      }).success
    ).toBe(true);
  });

  it("should reject reversed date range", () => {
    expect(
      searchEventSchema.safeParse({
        startDate: "2099-12-31",
        endDate: "2099-01-01",
      }).success
    ).toBe(false);
  });

  it("should reject invalid calendar dates", () => {
    expect(
      searchEventSchema.safeParse({
        startDate: "2099-02-30",
      }).success
    ).toBe(false);
  });

  it("should reject reversed price range", () => {
    expect(
      searchEventSchema.safeParse({
        minPrice: "500",
        maxPrice: "100",
      }).success
    ).toBe(false);
  });

  it.each(["-1", "abc", "", " ", "Infinity", "0x10"])(
    "should reject invalid price filter: %s",
    (minPrice) => {
      expect(
        searchEventSchema.safeParse({
          minPrice,
        }).success
      ).toBe(false);
    }
  );

  it("should accept equal minimum and maximum prices", () => {
    expect(
      searchEventSchema.safeParse({
        minPrice: "500",
        maxPrice: "500",
      }).success
    ).toBe(true);
  });

  it("should reject unknown query parameters", () => {
    expect(
      searchEventSchema.safeParse({
        unknown: "value",
      }).success
    ).toBe(false);
  });

  it("should reject repeated price query parameters", () => {
    expect(
      searchEventSchema.safeParse({
        minPrice: ["100", "200"],
      }).success
    ).toBe(false);
  });
});

// ==========================================
// ADD SEATS VALIDATION
// ==========================================

describe("Add Seats Validation", () => {
  it("should accept a positive integer", () => {
    expect(
      addSeatsSchema.safeParse({
        seats: 50,
      }).success
    ).toBe(true);
  });

  it("should accept one seat", () => {
    expect(
      addSeatsSchema.safeParse({
        seats: 1,
      }).success
    ).toBe(true);
  });

  it.each([
    0,
    -1,
    1.5,
    "50",
    null,
    2147483648,
  ])("should reject invalid seats: %s", (seats) => {
    expect(
      addSeatsSchema.safeParse({
        seats,
      }).success
    ).toBe(false);
  });

  it("should reject missing seats", () => {
    expect(
      addSeatsSchema.safeParse({}).success
    ).toBe(false);
  });

  it("should reject unknown fields", () => {
    expect(
      addSeatsSchema.safeParse({
        seats: 50,
        role: "admin",
      }).success
    ).toBe(false);
  });
});