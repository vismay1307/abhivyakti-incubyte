import { describe, expect, it } from "vitest";

import {
  bookEventSchema,
  bookingIdSchema,
} from "../../../src/validators/booking.validators.js";

describe("Booking Validators", () => {
  describe("bookEventSchema", () => {
    it("should accept a valid booking request", () => {
      const result = bookEventSchema.safeParse({
        tickets: 2,
      });

      expect(result.success).toBe(true);
    });

    it("should accept one ticket", () => {
      expect(
        bookEventSchema.safeParse({ tickets: 1 }).success
      ).toBe(true);
    });

    it("should accept the maximum supported integer", () => {
      expect(
        bookEventSchema.safeParse({
          tickets: 2147483647,
        }).success
      ).toBe(true);
    });

    it.each([
      ["zero", 0],
      ["negative", -2],
      ["decimal", 2.5],
      ["string", "2"],
      ["null", null],
      ["boolean", true],
      ["NaN", NaN],
      ["Infinity", Infinity],
      ["integer overflow", 2147483648],
    ])("should reject %s ticket quantity", (_label, tickets) => {
      expect(
        bookEventSchema.safeParse({ tickets }).success
      ).toBe(false);
    });

    it("should reject missing ticket quantity", () => {
      expect(
        bookEventSchema.safeParse({}).success
      ).toBe(false);
    });

    it("should reject additional fields", () => {
      expect(
        bookEventSchema.safeParse({
          tickets: 2,
          extra: "invalid",
        }).success
      ).toBe(false);
    });

    it("should reject client-provided user ID", () => {
      expect(
        bookEventSchema.safeParse({
          tickets: 2,
          userId: "another-user",
        }).success
      ).toBe(false);
    });

    it("should reject client-provided total price", () => {
      expect(
        bookEventSchema.safeParse({
          tickets: 2,
          totalPrice: 1,
        }).success
      ).toBe(false);
    });

    it("should reject client-provided status", () => {
      expect(
        bookEventSchema.safeParse({
          tickets: 2,
          status: "confirmed",
        }).success
      ).toBe(false);
    });

    it("should reject null request body", () => {
      expect(
        bookEventSchema.safeParse(null).success
      ).toBe(false);
    });

    it("should reject an array request body", () => {
      expect(
        bookEventSchema.safeParse([{ tickets: 2 }]).success
      ).toBe(false);
    });
  });

  describe("bookingIdSchema", () => {
    it("should accept a valid UUID", () => {
      expect(
        bookingIdSchema.safeParse(
          "550e8400-e29b-41d4-a716-446655440000"
        ).success
      ).toBe(true);
    });

    it.each([
      "invalid-id",
      "",
      "123",
      null,
      undefined,
    ])("should reject invalid booking ID: %s", (id) => {
      expect(
        bookingIdSchema.safeParse(id).success
      ).toBe(false);
    });
  });
});