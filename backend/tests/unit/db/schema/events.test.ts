import { describe, it, expect } from "vitest";
import { getTableConfig } from "drizzle-orm/pg-core";

import { events } from "../../../../src/db/schema/events.js";

describe("Events Database Schema", () => {
  it("should have the correct table name", () => {
    expect(getTableConfig(events).name).toBe("events");
  });

  it("should have a UUID primary key with default generation", () => {
    expect(events.id.getSQLType()).toBe("uuid");
    expect(events.id.primary).toBe(true);
    expect(events.id.hasDefault).toBe(true);
  });

  it("should have a unique and required event code", () => {
    expect(events.event_code.isUnique).toBe(true);
    expect(events.event_code.notNull).toBe(true);
    expect(events.event_code.getSQLType()).toBe("varchar(50)");
  });

  it("should require event name, venue and category", () => {
    expect(events.name.notNull).toBe(true);
    expect(events.venue.notNull).toBe(true);
    expect(events.category.notNull).toBe(true);
  });

  it("should store event date with timezone", () => {
    expect(events.event_date.getSQLType()).toBe(
      "timestamp with time zone"
    );

    expect(events.event_date.notNull).toBe(true);
  });

  it("should store ticket price as an exact numeric value", () => {
    expect(events.ticket_price.getSQLType()).toBe(
      "numeric(12, 2)"
    );

    expect(events.ticket_price.notNull).toBe(true);
  });

  it("should store available seats as an integer", () => {
    expect(events.available_seats.getSQLType()).toBe("integer");
    expect(events.available_seats.notNull).toBe(true);
  });

  it("should have created and updated timestamps", () => {
    expect(events.created_at.notNull).toBe(true);
    expect(events.created_at.hasDefault).toBe(true);

    expect(events.updated_at.notNull).toBe(true);
    expect(events.updated_at.hasDefault).toBe(true);
  });

  it("should have non-negative price and seat constraints", () => {
    const checks = getTableConfig(events).checks;

    const names = checks.map((constraint) => constraint.name);

    expect(names).toContain("events_ticket_price_non_negative");
    expect(names).toContain("events_available_seats_non_negative");
  });
});