import {
  describe,
  expect,
  it,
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
});