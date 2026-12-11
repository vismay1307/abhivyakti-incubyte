import { describe, it, expect } from "vitest";
import request from "supertest";

import {
  setupEventTests,
} from "../../helpers/event-test.helper.js";

describe("POST /api/events/:id/add-seats", () => {
  const ctx = setupEventTests("SEATS-TEST");

  const missingId =
    "550e8400-e29b-41d4-a716-446655440099";

  it("should allow admins to add seats", async () => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({
        seats: 50,
      });

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      success: true,
      message: "Seats added successfully",
      data: {
        id: event.id,
        availableSeats: 150,
      },
    });

    const stored = await ctx.repository.findById(
      event.id
    );

    expect(stored?.available_seats).toBe(150);
  });

  it("should add seats to a sold-out event", async () => {
    const event = await ctx.createTestEvent({
      available_seats: 0,
    });

    const response = await request(ctx.app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({
        seats: 20,
      });

    expect(response.status).toBe(200);
    expect(response.body.data.availableSeats).toBe(20);
  });

  it("should reject seat additions by customers", async () => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${ctx.customerToken}`)
      .send({
        seats: 50,
      });

    expect(response.status).toBe(403);

    const stored = await ctx.repository.findById(
      event.id
    );

    expect(stored?.available_seats).toBe(100);
  });

  it("should reject unauthenticated requests", async () => {
    const response = await request(ctx.app)
      .post(`/api/events/${missingId}/add-seats`)
      .send({
        seats: 50,
      });

    expect(response.status).toBe(401);
  });

  it("should reject invalid authentication tokens", async () => {
    const response = await request(ctx.app)
      .post(`/api/events/${missingId}/add-seats`)
      .set("Authorization", "Bearer invalid-token")
      .send({
        seats: 50,
      });

    expect(response.status).toBe(401);
  });

  it("should reject invalid event IDs", async () => {
    const response = await request(ctx.app)
      .post("/api/events/invalid-id/add-seats")
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({
        seats: 50,
      });

    expect(response.status).toBe(400);
  });

  it("should return 404 for missing events", async () => {
    const response = await request(ctx.app)
      .post(`/api/events/${missingId}/add-seats`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({
        seats: 50,
      });

    expect(response.status).toBe(404);
  });

  it.each([
    {},
    { seats: 0 },
    { seats: -10 },
    { seats: 1.5 },
    { seats: "50" },
    { seats: null },
    { seats: 2147483648 },
    { seats: 50, unknownField: true },
  ])("should reject invalid seat additions: %j", async (body) => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send(body);

    expect(response.status).toBe(400);

    expect(response.body.error.code).toBe(
      "VALIDATION_ERROR"
    );

    const stored = await ctx.repository.findById(
      event.id
    );

    expect(stored?.available_seats).toBe(100);
  });

  it("should handle concurrent seat additions atomically", async () => {
    const event = await ctx.createTestEvent();

    const responses = await Promise.all(
      [20, 30, 50].map((seats) =>
        request(ctx.app)
          .post(`/api/events/${event.id}/add-seats`)
          .set(
            "Authorization",
            `Bearer ${ctx.adminToken}`
          )
          .send({ seats })
      )
    );

    expect(
      responses.map((response) => response.status)
    ).toEqual([200, 200, 200]);

    const stored = await ctx.repository.findById(
      event.id
    );

    expect(stored?.available_seats).toBe(200);
  });

  it("should reject seat count overflow without modifying inventory", async () => {
    const event = await ctx.createTestEvent({
      available_seats: 2147483647,
    });

    const response = await request(ctx.app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({
        seats: 1,
      });

    expect(response.status).toBe(400);

    expect(response.body.error.code).toBe(
      "SEAT_LIMIT_EXCEEDED"
    );

    const stored = await ctx.repository.findById(
      event.id
    );

    expect(stored?.available_seats).toBe(2147483647);
  });

  it("should reflect updated seats in upcoming events", async () => {
    const event = await ctx.createTestEvent();

    const updated = await request(ctx.app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${ctx.adminToken}`)
      .send({
        seats: 50,
      });

    expect(updated.status).toBe(200);

    const response = await request(ctx.app)
      .get("/api/events")
      .set("Authorization", `Bearer ${ctx.customerToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: event.id,
          availableSeats: 150,
        }),
      ])
    );
  });
});