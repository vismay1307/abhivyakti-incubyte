import { describe, expect, it } from "vitest";

import {
  bookingQueryKeys,
} from "../../../src/api/booking-query-keys.ts";

describe("Booking Query Keys", () => {
  it("should define the root booking key", () => {
    expect(bookingQueryKeys.all).toEqual([
      "bookings",
    ]);
  });

  it("should define the current user's bookings key", () => {
    expect(
      bookingQueryKeys.mine("user-123")
    ).toEqual([
      "bookings",
      "mine",
      "user-123",
    ]);
  });

  it("should isolate different users' booking caches", () => {
    expect(
      bookingQueryKeys.mine("user-123")
    ).not.toEqual(
      bookingQueryKeys.mine("user-456")
    );
  });
});