import { describe, expect, it } from "vitest";

import {
  calculateBookingTotal,
  formatBookingPrice,
} from "../../../src/utils/booking-price.ts";

describe("Booking Price", () => {
  it("should calculate the price of one ticket", () => {
    expect(
      calculateBookingTotal(499, 1)
    ).toBe("499.00");
  });

  it("should calculate multiple tickets", () => {
    expect(
      calculateBookingTotal(499, 2)
    ).toBe("998.00");
  });

  it("should calculate free tickets", () => {
    expect(
      calculateBookingTotal(0, 5)
    ).toBe("0.00");
  });

  it("should avoid floating-point precision errors", () => {
    expect(
      calculateBookingTotal(0.1, 3)
    ).toBe("0.30");
  });

  it("should preserve decimal ticket prices", () => {
    expect(
      calculateBookingTotal(99.99, 3)
    ).toBe("299.97");
  });

  it("should handle large booking totals exactly", () => {
    expect(
      calculateBookingTotal(
        9_999_999_999.99,
        2_147_483_647
      )
    ).toBe("21474836469978525163.53");
  });

  it("should reject negative prices", () => {
    expect(() =>
      calculateBookingTotal(-100, 2)
    ).toThrow();
  });

  it("should reject invalid quantities", () => {
    expect(() =>
      calculateBookingTotal(100, 1.5)
    ).toThrow();
  });

  it("should format prices in Indian currency", () => {
    expect(
      formatBookingPrice("998.00")
    ).toBe("₹998.00");
  });

  it("should preserve large amounts when formatting", () => {
    expect(
      formatBookingPrice("12345678901234567.89")
    ).toBe("₹12,34,56,78,90,12,34,567.89");
  });
});