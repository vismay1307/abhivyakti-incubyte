import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { eq, like } from "drizzle-orm";
import { createApp } from "../../../src/app.js";
import { env } from "../../../src/config/index.js";
import { createDatabase, closeDatabase } from "../../../src/db/index.js";
import { bookings } from "../../../src/db/schema/bookings.js";
import { events } from "../../../src/db/schema/events.js";
import { users } from "../../../src/db/schema/users.js";
import { generateToken } from "../../../src/utils/jwt.js";

const MAX_SEATS = 2147483647;

describe("event inventory with bookings", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const email = `inventory-test-${suffix}@example.com`;
  const eventCode = `INV-GUARD-${suffix}`;
  let database: ReturnType<typeof createDatabase>;
  let app: ReturnType<typeof createApp>;
  let customerId: string;
  let eventId: string;
  let customerToken: string;
  const adminToken = generateToken({
    userId: "550e8400-e29b-41d4-a716-446655440000",
    role: "admin",
  });

  const cleanup = async () => {
    if (!database) return;
    const matchingEvents = await database.db
      .select({ id: events.id })
      .from(events)
      .where(like(events.event_code, "INV-GUARD-%"));
    if (matchingEvents.length) {
      await database.db.delete(bookings).where(
        eq(bookings.event_id, matchingEvents[0]!.id)
      );
    }
    await database.db.delete(events).where(like(events.event_code, "INV-GUARD-%"));
    await database.db.delete(users).where(eq(users.email, email));
  };

  beforeAll(async () => {
    if (env.NODE_ENV !== "test" || !env.TEST_DATABASE_URL || env.TEST_DATABASE_URL === env.DATABASE_URL) {
      throw new Error("Isolated test database required");
    }
    database = createDatabase(env.TEST_DATABASE_URL);
    app = createApp(env.CLIENT_URL, undefined, database.db);
  });

  beforeEach(async () => {
    await cleanup();
    const [user] = await database.db.insert(users).values({
      full_name: "Inventory Test Customer",
      email,
      password_hash: "test-hash",
      role: "customer",
    }).returning();
    if (!user) throw new Error("Failed to create inventory test user");
    customerId = user.id;
    customerToken = generateToken({ userId: customerId, role: "customer" });
    const [event] = await database.db.insert(events).values({
      event_code: eventCode,
      name: "Inventory Test Event",
      venue: "Test Venue",
      category: "Test",
      event_date: new Date("2099-06-15T12:00:00Z"),
      ticket_price: "10.00",
      available_seats: 100,
    }).returning();
    if (!event) throw new Error("Failed to create inventory test event");
    eventId = event.id;
  });

  afterAll(async () => {
    if (!database) return;
    try {
      await cleanup();
    } finally {
      await closeDatabase(database.pool);
    }
  });

  const book = (tickets: number) => request(app)
    .post(`/api/events/${eventId}/book`)
    .set("Authorization", `Bearer ${customerToken}`)
    .send({ tickets });

  const inventory = async () => {
    const [event] = await database.db.select().from(events).where(eq(events.id, eventId));
    return event?.available_seats;
  };

  const confirmedTickets = async () => {
    const statuses = await database.db.select({ tickets: bookings.tickets, status: bookings.status })
      .from(bookings)
      .where(eq(bookings.event_id, eventId));
    return statuses.filter((booking) => booking.status === "confirmed")
      .reduce((total, booking) => total + booking.tickets, 0);
  };

  const addSeats = (seats: number) => request(app)
    .post(`/api/events/${eventId}/add-seats`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ seats });

  const updateSeats = (availableSeats: number) => request(app)
    .put(`/api/events/${eventId}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ availableSeats });

  it("adds seats while including confirmed bookings in the combined limit", async () => {
    const response = await book(4);
    expect(response.status).toBe(201);
    const added = await addSeats(5);
    expect(added.status).toBe(200);
    expect(await inventory()).toBe(101);
    expect(await confirmedTickets()).toBe(4);
  });

  it("updates available seats while including confirmed bookings in the combined limit", async () => {
    expect((await book(4)).status).toBe(201);
    const updated = await updateSeats(90);
    expect(updated.status).toBe(200);
    expect(await inventory()).toBe(90);
    expect(await confirmedTickets()).toBe(4);
  });

  it("rejects add-seats when inventory plus confirmed tickets would exceed the integer maximum", async () => {
    await database.db.update(events).set({ available_seats: MAX_SEATS }).where(eq(events.id, eventId));
    expect((await book(2)).status).toBe(201);
    expect(await inventory()).toBe(MAX_SEATS - 2);
    const added = await addSeats(1);
    expect(added.status).toBe(400);
    expect(added.body.error.code).toBe("SEAT_LIMIT_EXCEEDED");
    expect(await inventory()).toBe(MAX_SEATS - 2);
    expect(await confirmedTickets()).toBe(2);
  });

  it("rejects availableSeats updates that exceed the combined integer limit without changing inventory", async () => {
    await database.db.update(events).set({ available_seats: MAX_SEATS }).where(eq(events.id, eventId));
    expect((await book(2)).status).toBe(201);
    const updated = await updateSeats(MAX_SEATS - 1);
    expect(updated.status).toBe(400);
    expect(updated.body.error.code).toBe("SEAT_LIMIT_EXCEEDED");
    expect(await inventory()).toBe(MAX_SEATS - 2);
    expect(await confirmedTickets()).toBe(2);
  });

  it("excludes cancelled bookings from the confirmed ticket total", async () => {
    await database.db.update(events).set({ available_seats: MAX_SEATS - 1 }).where(eq(events.id, eventId));
    await database.db.insert(bookings).values({
      user_id: customerId,
      event_id: eventId,
      tickets: 20,
      total_price: "200.00",
      status: "cancelled",
      cancelled_at: new Date(),
    });
    const added = await addSeats(1);
    expect(added.status).toBe(200);
    expect(await inventory()).toBe(MAX_SEATS);
    expect(await confirmedTickets()).toBe(0);
  });

  it("serializes concurrent booking, cancellation, and inventory changes safely", async () => {
    const initialBooking = await book(3);
    expect(initialBooking.status).toBe(201);
    const bookingId = initialBooking.body.data.id as string;
    const operations = await Promise.all([
      book(2),
      request(app).post(`/api/bookings/${bookingId}/cancel`).set("Authorization", `Bearer ${customerToken}`),
      addSeats(5),
      updateSeats(80),
    ]);
    expect(operations.map((response) => response.status)).toEqual([201, 200, 200, 200]);
    const total = (await inventory() ?? 0) + await confirmedTickets();
    expect(total).toBeLessThanOrEqual(MAX_SEATS);
    expect(await inventory()).toBeGreaterThanOrEqual(0);
  });

  it("allows cancellation after valid admin inventory changes", async () => {
    const booked = await book(2);
    expect(booked.status).toBe(201);
    const added = await addSeats(5);
    expect(added.status).toBe(200);
    const cancelled = await request(app)
      .post(`/api/bookings/${booked.body.data.id}/cancel`)
      .set("Authorization", `Bearer ${customerToken}`);
    expect(cancelled.status).toBe(200);
    expect(await inventory()).toBe(105);
    expect(await confirmedTickets()).toBe(0);
  });
});
