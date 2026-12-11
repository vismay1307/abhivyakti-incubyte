import { describe, it, expect } from "vitest";
import request from "supertest";

import {
  setupEventTests,
} from "../../helpers/event-test.helper.js";

describe("PUT /api/events/:id", () => {
  const ctx = setupEventTests("UPDATE-TEST");

  const missingId =
    "550e8400-e29b-41d4-a716-446655440099";

  it("should allow admins to update an event", async () => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({
        name: "Updated Festival",
        ticketPrice: 599,
      });

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      success: true,
      message: "Event updated successfully",
      data: {
        id: event.id,
        name: "Updated Festival",
        ticketPrice: 599,
        venue: event.venue,
        availableSeats: 100,
      },
    });

    const stored = await ctx.repository.findById(event.id);

    expect(stored?.name).toBe("Updated Festival");
    expect(stored?.ticket_price).toBe("599.00");
  });

  it("should reject updates by customers", async () => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${ctx.customerToken}`)
      .send({ name: "Unauthorized Update" });

    expect(response.status).toBe(403);

    const stored = await ctx.repository.findById(event.id);

    expect(stored?.name).toBe(event.name);
  });

  it("should reject unauthenticated updates", async () => {
    const response = await request(ctx.app)
      .put(`/api/events/${missingId}`)
      .send({ name: "Updated Event" });

    expect(response.status).toBe(401);
  });

  it("should reject invalid event IDs", async () => {
    const response = await request(ctx.app)
      .put("/api/events/invalid-id")
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({ name: "Updated Event" });

    expect(response.status).toBe(400);
  });

  it("should return 404 for missing events", async () => {
    const response = await request(ctx.app)
      .put(`/api/events/${missingId}`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({ name: "Updated Event" });

    expect(response.status).toBe(404);
  });

  it.each([
    {},
    { ticketPrice: -100 },
    { availableSeats: -1 },
    { availableSeats: 1.5 },
    { eventDate: "invalid-date" },
    { name: "   " },
    { unknownField: "value" },
  ])("should reject invalid update: %j", async (body) => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send(body);

    expect(response.status).toBe(400);

    const stored = await ctx.repository.findById(event.id);

    expect(stored).toEqual(event);
  });

  it("should reject duplicate event codes", async () => {
    const first = await ctx.createTestEvent();

    const second = await ctx.createTestEvent({
      event_code: "UPDATE-TEST-SECOND",
    });

    const response = await request(ctx.app)
      .put(`/api/events/${second.id}`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({
        eventCode: first.event_code.toLowerCase(),
      });

    expect(response.status).toBe(409);

    const stored = await ctx.repository.findById(second.id);

    expect(stored?.event_code).toBe(second.event_code);
  });

  it("should allow retaining the same event code", async () => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({
        eventCode: event.event_code,
      });

    expect(response.status).toBe(200);
  });

  it("should prevent concurrent duplicate code updates", async () => {
    const first = await ctx.createTestEvent();

    const second = await ctx.createTestEvent({
      event_code: "UPDATE-TEST-SECOND",
    });

    const responses = await Promise.all(
      [first, second].map((event) =>
        request(ctx.app)
          .put(`/api/events/${event.id}`)
          .set("Authorization", `Bearer ${ctx.adminToken}`)
          .send({
            eventCode: "UPDATE-TEST-SHARED",
          })
      )
    );

    expect(
      responses.map((response) => response.status).sort(
        (a, b) => a - b
      )
    ).toEqual([200, 409]);
  });
});