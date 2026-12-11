import { describe, expect, it } from "vitest";
import { getTableConfig } from "drizzle-orm/pg-core";
import { bookings } from "../../../../src/db/schema/bookings.js";

describe("Bookings Schema", () => {
  const config = getTableConfig(bookings);

  it("should define the bookings table", () => {
    expect(config.name).toBe("bookings");
  });

  it("should have a primary key", () => {
    expect(bookings.id.primary).toBe(true);
  });

  it("should require a user ID", () => {
    expect(bookings.user_id.notNull).toBe(true);
  });

  it("should require an event ID", () => {
    expect(bookings.event_id.notNull).toBe(true);
  });

  it("should have two foreign keys", () => {
    expect(config.foreignKeys).toHaveLength(2);
  });

  it("should require ticket quantity", () => {
    expect(bookings.tickets.notNull).toBe(true);
  });

  it("should require total price", () => {
    expect(bookings.total_price.notNull).toBe(true);
  });

  it("should support confirmed and cancelled statuses", () => {
    expect(bookings.status.enumValues).toEqual([
      "confirmed",
      "cancelled",
    ]);
  });

  it("should default to confirmed status", () => {
    expect(bookings.status.default).toBe("confirmed");
  });

  it("should have a default booking date", () => {
    expect(bookings.booking_date.hasDefault).toBe(true);
  });

  it("should allow a nullable cancellation date", () => {
    expect(bookings.cancelled_at.notNull).toBe(false);
  });

  it("should define ticket and price constraints", () => {
    const names = config.checks.map((check) => check.name);

    expect(names).toContain("bookings_tickets_positive");
    expect(names).toContain("bookings_total_price_non_negative");
  });
});