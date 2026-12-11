import {
  eq,
  and,
  desc,
} from "drizzle-orm";
import { events } from "../db/schema/events.js";
import type {
  NodePgDatabase,
} from "drizzle-orm/node-postgres";

import { bookings } from "../db/schema/bookings.js";

// Type inferred from the Drizzle schema.
export type Booking = typeof bookings.$inferSelect;

// Only fields required to create a booking.
export type CreateBookingData = Pick<
  typeof bookings.$inferInsert,
  "user_id" |
  "event_id" |
  "tickets" |
  "total_price"
>;
export type BookingWithEvent = {
  booking: Booking;
  event: {
    id: string;
    name: string;
    venue: string;
    category: string;
    event_date: Date;
  };
};
// Accept either the database or a transaction executor.
export type BookingDatabase = Pick<
  NodePgDatabase,
  "select" | "insert" | "update"
>;

export class BookingRepository {
  constructor(
    private readonly db: BookingDatabase
  ) {}

  // ==========================================
  // CREATE BOOKING
  // ==========================================

  async createBooking(
    input: CreateBookingData
  ): Promise<Booking> {
    const [booking] = await this.db
      .insert(bookings)
      .values(input)
      .returning();

    if (!booking) {
      throw new Error("Failed to create booking");
    }

    return booking;
  }

  // ==========================================
  // FIND BOOKING BY ID
  // ==========================================

  async findById(
    id: string
  ): Promise<Booking | null> {
    const [booking] = await this.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, id))
      .limit(1);

    return booking ?? null;
  }

  // ==========================================
  // FIND ALL BOOKINGS BY USER ID
  // ==========================================

  async findByUserId(
    userId: string
  ): Promise<Booking[]> {
    return this.db
      .select()
      .from(bookings)
      .where(eq(bookings.user_id, userId))
      .orderBy(
        desc(bookings.booking_date),
        desc(bookings.id)
      );
  }

  // ==========================================
  // FIND BOOKING BY ID AND USER ID
  // ==========================================

  async findByIdAndUserId(
    id: string,
    userId: string
  ): Promise<Booking | null> {
    const [booking] = await this.db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.id, id),
          eq(bookings.user_id, userId)
        )
      )
      .limit(1);

    return booking ?? null;
  }

  // ==========================================
  // MARK BOOKING AS CANCELLED
  // ==========================================

  async markAsCancelled(
    id: string
  ): Promise<Booking | null> {
    const now = new Date();

    const [booking] = await this.db
      .update(bookings)
      .set({
        status: "cancelled",
        cancelled_at: now,
        updated_at: now,
      })
      .where(
        and(
          eq(bookings.id, id),
          eq(bookings.status, "confirmed")
        )
      )
      .returning();

    return booking ?? null;
  }
  async findByUserIdWithEvents(
  userId: string
): Promise<BookingWithEvent[]> {
  return this.db
    .select({
      booking: bookings,
      event: {
        id: events.id,
        name: events.name,
        venue: events.venue,
        category: events.category,
        event_date: events.event_date,
      },
    })
    .from(bookings)
    .innerJoin(
      events,
      eq(bookings.event_id, events.id)
    )
    .where(eq(bookings.user_id, userId))
    .orderBy(
      desc(bookings.booking_date),
      desc(bookings.id)
    );
}
}