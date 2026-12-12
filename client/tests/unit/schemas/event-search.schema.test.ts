import { describe, expect, it } from "vitest";

import {
  eventSearchSchema,
  toEventSearchFilters,
} from "../../../src/schemas/event-search.schema";

describe("Event Search Schema", () => {
  it("should accept empty filters", () => {
    expect(
      eventSearchSchema.safeParse({}).success
    ).toBe(true);
  });

  it("should trim text filters", () => {
    const result = eventSearchSchema.parse({
      name: "  Music  ",
      venue: "  Ahmedabad  ",
      category: "  Concert  ",
    });

    expect(result.name).toBe("Music");
    expect(result.venue).toBe("Ahmedabad");
    expect(result.category).toBe("Concert");
  });

  it("should accept valid date ranges", () => {
    expect(
      eventSearchSchema.safeParse({
        startDate: "2027-01-01",
        endDate: "2027-01-31",
      }).success
    ).toBe(true);
  });

  it("should accept the same start and end date", () => {
    expect(
      eventSearchSchema.safeParse({
        startDate: "2027-01-01",
        endDate: "2027-01-01",
      }).success
    ).toBe(true);
  });

  it("should reject reversed date ranges", () => {
    expect(
      eventSearchSchema.safeParse({
        startDate: "2027-02-01",
        endDate: "2027-01-01",
      }).success
    ).toBe(false);
  });

  it("should reject invalid dates", () => {
    expect(
      eventSearchSchema.safeParse({
        startDate: "2027-02-30",
      }).success
    ).toBe(false);
  });

  it("should accept zero as minimum price", () => {
    expect(
      eventSearchSchema.safeParse({
        minPrice: "0",
        maxPrice: "1000",
      }).success
    ).toBe(true);
  });

  it("should reject negative prices", () => {
    expect(
      eventSearchSchema.safeParse({
        minPrice: "-100",
      }).success
    ).toBe(false);
  });

  it("should reject non-numeric prices", () => {
    expect(
      eventSearchSchema.safeParse({
        maxPrice: "abc",
      }).success
    ).toBe(false);
  });

  it("should reject reversed price ranges", () => {
    expect(
      eventSearchSchema.safeParse({
        minPrice: "1000",
        maxPrice: "100",
      }).success
    ).toBe(false);
  });

  it("should accept equal minimum and maximum prices", () => {
    expect(
      eventSearchSchema.safeParse({
        minPrice: "500",
        maxPrice: "500",
      }).success
    ).toBe(true);
  });

  it("should reject prices with more than two decimal places", () => {
    expect(
      eventSearchSchema.safeParse({
        minPrice: "10.123",
      }).success
    ).toBe(false);
  });

  it("should reject prices above the database price limit", () => {
    expect(
      eventSearchSchema.safeParse({
        maxPrice: "10000000000",
      }).success
    ).toBe(false);
  });

  it("should reject excessively long text filters", () => {
    expect(
      eventSearchSchema.safeParse({
        name: "a".repeat(256),
      }).success
    ).toBe(false);
  });

  it("should omit empty filters", () => {
    const result = toEventSearchFilters({
      name: "",
      venue: "   ",
      category: "",
      startDate: "",
      endDate: "",
      minPrice: "",
      maxPrice: "",
    });

    expect(result).toEqual({});
  });

  it("should convert price strings to numbers", () => {
    const result = toEventSearchFilters({
      name: "Music",
      minPrice: "0",
      maxPrice: "499.50",
    });

    expect(result).toEqual({
      name: "Music",
      minPrice: 0,
      maxPrice: 499.5,
    });
  });

  it("should preserve valid date filters", () => {
    expect(
      toEventSearchFilters({
        startDate: "2027-01-01",
        endDate: "2027-01-31",
      })
    ).toEqual({
      startDate: "2027-01-01",
      endDate: "2027-01-31",
    });
  });
});