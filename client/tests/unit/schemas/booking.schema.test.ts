import { describe, expect, it } from "vitest";

import {
  createBookingSchema,
} from "../../../src/schemas/booking.schema.ts";

describe("Booking Schema", () => {
  const schema = createBookingSchema(10);

  it("should accept one ticket", () => {
    expect(
      schema.safeParse({ tickets: 1 }).success
    ).toBe(true);
  });

  it("should accept multiple tickets", () => {
    expect(
      schema.safeParse({ tickets: 5 }).success
    ).toBe(true);
  });

  it("should accept all available seats", () => {
    expect(
      schema.safeParse({ tickets: 10 }).success
    ).toBe(true);
  });

  it("should reject zero tickets", () => {
    expect(
      schema.safeParse({ tickets: 0 }).success
    ).toBe(false);
  });

  it("should reject negative tickets", () => {
    expect(
      schema.safeParse({ tickets: -1 }).success
    ).toBe(false);
  });

  it("should reject decimal quantities", () => {
    expect(
      schema.safeParse({ tickets: 1.5 }).success
    ).toBe(false);
  });

  it("should reject quantities exceeding available seats", () => {
    expect(
      schema.safeParse({ tickets: 11 }).success
    ).toBe(false);
  });

  it("should reject missing quantities", () => {
    expect(
      schema.safeParse({}).success
    ).toBe(false);
  });

  it("should reject string quantities", () => {
    expect(
      schema.safeParse({ tickets: "2" }).success
    ).toBe(false);
  });

  it("should reject NaN", () => {
    expect(
      schema.safeParse({ tickets: NaN }).success
    ).toBe(false);
  });

  it("should reject Infinity", () => {
    expect(
      schema.safeParse({ tickets: Infinity }).success
    ).toBe(false);
  });

  it("should reject booking when no seats are available", () => {
    const soldOutSchema = createBookingSchema(0);

    expect(
      soldOutSchema.safeParse({
        tickets: 1,
      }).success
    ).toBe(false);
  });

  it("should reject quantities above the PostgreSQL integer limit", () => {
    const largeSchema =
      createBookingSchema(3_000_000_000);

    expect(
      largeSchema.safeParse({
        tickets: 2_147_483_648,
      }).success
    ).toBe(false);
  });
});