import {
  describe,
  expect,
  it,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import {
  eventFormSchema,
  addSeatsSchema,
  toCreateEventRequest,
  toEventFormValues,
} from "../../../src/schemas/admin-event.schema";

import { eventFixture } from "../../mocks/event.fixture";

const validInput = {
  eventCode: "music001",
  name: "Music Festival",
  venue: "Ahmedabad",
  category: "Concert",
  eventDate: "2099-01-15T17:30",
  ticketPrice: 499,
  availableSeats: 100,
};

describe("Event Form Schema", () => {
  it("should accept valid event details", () => {
    expect(
      eventFormSchema.safeParse(validInput).success
    ).toBe(true);
  });

  it("should normalize event codes to uppercase", () => {
    expect(
      eventFormSchema.parse({
        ...validInput,
        eventCode: " music001 ",
      }).eventCode
    ).toBe("MUSIC001");
  });

  it("should trim event text fields", () => {
    const result = eventFormSchema.parse({
      ...validInput,
      name: " Music Festival ",
      venue: " Ahmedabad ",
      category: " Concert ",
    });

    expect(result.name).toBe("Music Festival");
    expect(result.venue).toBe("Ahmedabad");
    expect(result.category).toBe("Concert");
  });

  it.each([
    "eventCode",
    "name",
    "venue",
    "category",
    "eventDate",
  ] as const)(
    "should reject an empty %s",
    (field) => {
      expect(
        eventFormSchema.safeParse({
          ...validInput,
          [field]: "",
        }).success
      ).toBe(false);
    }
  );

  it.each([
    ["eventCode", 51],
    ["name", 256],
    ["venue", 256],
    ["category", 101],
  ] as const)(
    "should reject an oversized %s",
    (field, length) => {
      expect(
        eventFormSchema.safeParse({
          ...validInput,
          [field]: "a".repeat(length),
        }).success
      ).toBe(false);
    }
  );

  it("should accept free events", () => {
    expect(
      eventFormSchema.safeParse({
        ...validInput,
        ticketPrice: 0,
      }).success
    ).toBe(true);
  });

  it.each([
    -1,
    10.123,
    Infinity,
    NaN,
    10_000_000_000,
  ])(
    "should reject invalid ticket price %s",
    (ticketPrice) => {
      expect(
        eventFormSchema.safeParse({
          ...validInput,
          ticketPrice,
        }).success
      ).toBe(false);
    }
  );

  it("should accept two decimal places", () => {
    expect(
      eventFormSchema.safeParse({
        ...validInput,
        ticketPrice: 499.99,
      }).success
    ).toBe(true);
  });

  it("should accept zero available seats", () => {
    expect(
      eventFormSchema.safeParse({
        ...validInput,
        availableSeats: 0,
      }).success
    ).toBe(true);
  });

  it.each([-1, 1.5, NaN, 2147483648])(
    "should reject invalid seat count %s",
    (availableSeats) => {
      expect(
        eventFormSchema.safeParse({
          ...validInput,
          availableSeats,
        }).success
      ).toBe(false);
    }
  );

  it.each([
    "invalid-date",
    "2099-02-30T10:00",
    "2099-01-15T25:00",
  ])(
    "should reject invalid datetime %s",
    (eventDate) => {
      expect(
        eventFormSchema.safeParse({
          ...validInput,
          eventDate,
        }).success
      ).toBe(false);
    }
  );

  it("should convert IST form time to UTC", () => {
    expect(
      toCreateEventRequest(validInput).eventDate
    ).toBe("2099-01-15T12:00:00.000Z");
  });

  it("should convert backend UTC time to IST form values", () => {
    expect(
      toEventFormValues(eventFixture).eventDate
    ).toBe("2099-01-15T17:30");
  });

  it("should preserve event details when creating an API payload", () => {
    expect(
      toCreateEventRequest(validInput)
    ).toEqual({
      ...validInput,
      eventCode: "MUSIC001",
      eventDate: "2099-01-15T12:00:00.000Z",
    });
  });
});

describe("Add Seats Schema", () => {
  it("should accept a positive integer", () => {
    expect(
      addSeatsSchema.safeParse({
        seats: 50,
      }).success
    ).toBe(true);
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    2147483648,
  ])(
    "should reject invalid seat addition %s",
    (seats) => {
      expect(
        addSeatsSchema.safeParse({ seats }).success
      ).toBe(false);
    }
  );

  it("should accept the maximum integer value", () => {
    expect(
      addSeatsSchema.safeParse({
        seats: 2147483647,
      }).success
    ).toBe(true);
  });
  describe("Future Event Date Validation", () => {
  beforeEach(() => {
    vi.useFakeTimers();

    // 13 December 2026, 10:00 AM IST
    vi.setSystemTime(
      new Date("2026-12-13T04:30:00.000Z")
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should reject yesterday's date", () => {
    const result = eventFormSchema.safeParse({
      ...validInput,
      eventDate: "2026-12-12T19:00",
    });

    expect(result.success).toBe(false);
  });

  it("should reject today's past time", () => {
    const result = eventFormSchema.safeParse({
      ...validInput,
      eventDate: "2026-12-13T09:59",
    });

    expect(result.success).toBe(false);
  });

  it("should reject the exact current time", () => {
    const result = eventFormSchema.safeParse({
      ...validInput,
      eventDate: "2026-12-13T10:00",
    });

    expect(result.success).toBe(false);
  });

  it("should accept a future time on the same day", () => {
    const result = eventFormSchema.safeParse({
      ...validInput,
      eventDate: "2026-12-13T10:01",
    });

    expect(result.success).toBe(true);
  });

  it("should accept a future date", () => {
    const result = eventFormSchema.safeParse({
      ...validInput,
      eventDate: "2026-12-14T09:00",
    });

    expect(result.success).toBe(true);
  });

  it("should return a meaningful event date error", () => {
    const result = eventFormSchema.safeParse({
      ...validInput,
      eventDate: "2026-12-12T19:00",
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: ["eventDate"],
            message:
              "Event date and time must be in the future",
          }),
        ])
      );
    }
  });

  it("should reject a past date when creating an API payload", () => {
    expect(() =>
      toCreateEventRequest({
        ...validInput,
        eventDate: "2026-12-12T19:00",
      })
    ).toThrow();
  });

  it("should validate the date using IST instead of browser timezone", () => {
    const result = eventFormSchema.safeParse({
      ...validInput,

      // 10:01 AM IST = 04:31 AM UTC
      eventDate: "2026-12-13T10:01",
    });

    expect(result.success).toBe(true);
  });

  it("should handle the IST midnight boundary correctly", () => {
    // 13 December, 11:59 PM IST
    vi.setSystemTime(
      new Date("2026-12-13T18:29:00.000Z")
    );

    const result = eventFormSchema.safeParse({
      ...validInput,
      eventDate: "2026-12-14T00:00",
    });

    expect(result.success).toBe(true);
  });

  it("should preserve free and sold-out event support", () => {
    const result = eventFormSchema.safeParse({
      ...validInput,
      eventDate: "2026-12-14T10:00",
      ticketPrice: 0,
      availableSeats: 0,
    });

    expect(result.success).toBe(true);
  });
});
});