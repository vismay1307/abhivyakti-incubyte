import { describe, it, expect } from "vitest";
import request from "supertest";

import {
  setupEventTests,
} from "../../helpers/event-test.helper.js";

describe("DELETE /api/events/:id", () => {
  const ctx = setupEventTests("DELETE-TEST");

  const missingId =
    "550e8400-e29b-41d4-a716-446655440099";

  it("should allow admins to delete an event", async () => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${ctx.adminToken}`);

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      message: "Event deleted successfully",
    });

    expect(
      await ctx.repository.findById(event.id)
    ).toBeNull();
  });

  it("should reject deletion by customers", async () => {
    const event = await ctx.createTestEvent();

    const response = await request(ctx.app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${ctx.customerToken}`);

    expect(response.status).toBe(403);

    expect(
      await ctx.repository.findById(event.id)
    ).not.toBeNull();
  });

  it("should reject unauthenticated deletion", async () => {
    const response = await request(ctx.app)
      .delete(`/api/events/${missingId}`);

    expect(response.status).toBe(401);
  });

  it("should reject invalid authentication tokens", async () => {
    const response = await request(ctx.app)
      .delete(`/api/events/${missingId}`)
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("should reject invalid event IDs", async () => {
    const response = await request(ctx.app)
      .delete("/api/events/invalid-id")
      .set("Authorization", `Bearer ${ctx.adminToken}`);

    expect(response.status).toBe(400);
  });

  it("should return 404 for missing events", async () => {
    const response = await request(ctx.app)
      .delete(`/api/events/${missingId}`)
      .set("Authorization", `Bearer ${ctx.adminToken}`);

    expect(response.status).toBe(404);
  });

  it("should return 404 when deleting the same event twice", async () => {
    const event = await ctx.createTestEvent();

    const first = await request(ctx.app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${ctx.adminToken}`);

    expect(first.status).toBe(200);

    const second = await request(ctx.app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${ctx.adminToken}`);

    expect(second.status).toBe(404);
  });

  it("should remove deleted events from upcoming events", async () => {
    const event = await ctx.createTestEvent();

    const deleted = await request(ctx.app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${ctx.adminToken}`);

    expect(deleted.status).toBe(200);

    const response = await request(ctx.app)
      .get("/api/events")
      .set("Authorization", `Bearer ${ctx.customerToken}`);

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