import { describe, it, expect } from "vitest";
import request from "supertest";

import {
  setupEventTests,
} from "../../helpers/event-test.helper.js";

describe("GET /api/events/search", () => {
  const ctx = setupEventTests("SEARCH-TEST");

  it("should allow customers to search events", async () => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${ctx.customerToken}`)
      .query({ name: "Music" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: event.id,
          eventCode: event.event_code,
          ticketPrice: 499.99,
          availableSeats: 100,
        }),
      ])
    );
  });

  it("should allow admins to search events", async () => {
    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${ctx.adminToken}`);

    expect(response.status).toBe(200);
  });

  it("should reject unauthenticated search", async () => {
    const response = await request(ctx.app)
      .get("/api/events/search");

    expect(response.status).toBe(401);
  });

  it("should reject invalid authentication tokens", async () => {
    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it.each([
    { name: "mUsIc" },
    { venue: "ahmedabad" },
    { category: "music" },
    { minPrice: "400", maxPrice: "500" },
    { minPrice: "499.99", maxPrice: "499.99" },
    {
      startDate: "2099-06-01",
      endDate: "2099-06-30",
    },
  ])("should support search filter: %j", async (filters) => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${ctx.customerToken}`)
      .query(filters);

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: event.id,
        }),
      ])
    );
  });

  it("should combine multiple search filters", async () => {
    const matching = await ctx.createTestEvent();

    const nonMatching = await ctx.createTestEvent({
      event_code: "SEARCH-TEST-OTHER",
      venue: "Surat",
      ticket_price: "999.00",
    });

    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${ctx.customerToken}`)
      .query({
        name: "Music",
        venue: "Ahmedabad",
        category: "Music",
        minPrice: 100,
        maxPrice: 500,
      });

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: matching.id,
        }),
      ])
    );

    expect(response.body.data).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: nonMatching.id,
        }),
      ])
    );
  });

  it("should return upcoming events with empty filters", async () => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${ctx.customerToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: event.id,
        }),
      ])
    );
  });

  it("should exclude past events", async () => {
    const past = await ctx.createTestEvent({
      event_date: new Date("2000-01-01T10:00:00Z"),
    });

    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${ctx.customerToken}`)
      .query({ name: "Music" });

    expect(response.status).toBe(200);

    expect(response.body.data).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: past.id,
        }),
      ])
    );
  });

  it("should include sold-out events", async () => {
    const event = await ctx.createTestEvent({
      available_seats: 0,
    });

    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${ctx.customerToken}`)
      .query({ name: "Music" });

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: event.id,
          availableSeats: 0,
        }),
      ])
    );
  });

  it("should return empty results for unmatched filters", async () => {
    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${ctx.customerToken}`)
      .query({
        name: "NONEXISTENT-SEARCH-TEST-XYZ",
      });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  it.each([
    { minPrice: "500", maxPrice: "100" },
    { minPrice: "-1" },
    { maxPrice: "abc" },
    { minPrice: "" },
    { startDate: "invalid-date" },
    { startDate: "2099-02-30" },
    {
      startDate: "2099-12-31",
      endDate: "2099-01-01",
    },
    { unknownField: "value" },
  ])("should reject invalid filters: %j", async (filters) => {
    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${ctx.customerToken}`)
      .query(filters);

    expect(response.status).toBe(400);

    expect(response.body.error.code).toBe(
      "VALIDATION_ERROR"
    );
  });

  it("should reject repeated price parameters", async () => {
    const response = await request(ctx.app)
      .get("/api/events/search?minPrice=100&minPrice=200")
      .set("Authorization", `Bearer ${ctx.customerToken}`);

    expect(response.status).toBe(400);
  });

  it("should treat wildcard characters as literal text", async () => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${ctx.customerToken}`)
      .query({ name: "%" });

    expect(response.status).toBe(200);

    expect(response.body.data).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: event.id,
        }),
      ])
    );
  });
});