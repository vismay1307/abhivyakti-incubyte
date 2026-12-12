import { describe, expect, it } from "vitest";

import {
  getEventAvailability,
} from "../../../src/utils/event-availability.ts";

import {
  eventFixture,
} from "../../mocks/event.fixture";

const NOW = new Date(
  "2027-01-15T10:00:00.000Z"
).getTime();

describe("Event Availability", () => {
  it("should identify an available event", () => {
    expect(
      getEventAvailability(eventFixture, NOW)
    ).toBe("available");
  });

  it("should identify sold-out events", () => {
    expect(
      getEventAvailability(
        {
          ...eventFixture,
          availableSeats: 0,
        },
        NOW
      )
    ).toBe("sold-out");
  });

  it("should treat negative inventory as unavailable", () => {
    expect(
      getEventAvailability(
        {
          ...eventFixture,
          availableSeats: -1,
        },
        NOW
      )
    ).toBe("sold-out");
  });

  it("should identify past events", () => {
    expect(
      getEventAvailability(
        {
          ...eventFixture,
          eventDate: "2027-01-14T10:00:00.000Z",
        },
        NOW
      )
    ).toBe("started");
  });

  it("should identify an event starting exactly now", () => {
    expect(
      getEventAvailability(
        {
          ...eventFixture,
          eventDate: "2027-01-15T10:00:00.000Z",
        },
        NOW
      )
    ).toBe("started");
  });

  it("should prioritize started status over sold out", () => {
    expect(
      getEventAvailability(
        {
          ...eventFixture,
          eventDate: "2027-01-14T10:00:00.000Z",
          availableSeats: 0,
        },
        NOW
      )
    ).toBe("started");
  });

  it("should treat invalid event dates as unavailable", () => {
    expect(
      getEventAvailability(
        {
          ...eventFixture,
          eventDate: "invalid-date",
        },
        NOW
      )
    ).toBe("unavailable");
  });

  it("should allow booking for free events with seats", () => {
    expect(
      getEventAvailability(
        {
          ...eventFixture,
          ticketPrice: 0,
        },
        NOW
      )
    ).toBe("available");
  });
});