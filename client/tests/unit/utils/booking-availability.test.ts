import {
  describe,
  expect,
  it,
} from "vitest";

import { getCancellationEligibility } from "../../../src/utils/booking-availability.ts";

import { bookingHistoryFixture } from "../../mocks/booking.fixture";

const NOW = Date.parse(
  "2026-12-12T10:00:00.000Z"
);

describe("getCancellationEligibility", () => {
  it("should allow cancellation of a confirmed future booking", () => {
    expect(
      getCancellationEligibility(
        bookingHistoryFixture,
        NOW
      )
    ).toBe("eligible");
  });

  it("should reject an already cancelled booking", () => {
    expect(
      getCancellationEligibility(
        {
          ...bookingHistoryFixture,
          status: "cancelled",
        },
        NOW
      )
    ).toBe("cancelled");
  });

  it("should reject cancellation after the event starts", () => {
    expect(
      getCancellationEligibility(
        {
          ...bookingHistoryFixture,
          event: {
            ...bookingHistoryFixture.event,
            eventDate: "2026-12-11T10:00:00.000Z",
          },
        },
        NOW
      )
    ).toBe("started");
  });

  it("should reject cancellation exactly at the event start time", () => {
    expect(
      getCancellationEligibility(
        {
          ...bookingHistoryFixture,
          event: {
            ...bookingHistoryFixture.event,
            eventDate: new Date(NOW).toISOString(),
          },
        },
        NOW
      )
    ).toBe("started");
  });

  it("should reject cancellation for an invalid event date", () => {
    expect(
      getCancellationEligibility(
        {
          ...bookingHistoryFixture,
          event: {
            ...bookingHistoryFixture.event,
            eventDate: "invalid-date",
          },
        },
        NOW
      )
    ).toBe("unavailable");
  });

  it("should allow cancellation immediately before the event starts", () => {
    expect(
      getCancellationEligibility(
        {
          ...bookingHistoryFixture,
          event: {
            ...bookingHistoryFixture.event,
            eventDate: new Date(NOW + 1).toISOString(),
          },
        },
        NOW
      )
    ).toBe("eligible");
  });
});