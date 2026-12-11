import {
  eq,
  gt,
  gte,
  lte,
  lt,
  ilike,
  and,
  asc,
  sql,
  type SQL,
} from "drizzle-orm";

import type {
  NodePgDatabase,
} from "drizzle-orm/node-postgres";

import { events } from "../db/schema/events.js";

import type {
  SearchEventInput,
} from "../validators/event.validators.js";

// ==========================================
// TYPES
// ==========================================

export type Event = typeof events.$inferSelect;

export type CreateEventData = Pick<
  typeof events.$inferInsert,
  | "event_code"
  | "name"
  | "venue"
  | "category"
  | "event_date"
  | "ticket_price"
  | "available_seats"
>;

export type UpdateEventData = Partial<CreateEventData>;

// Escape SQL LIKE wildcard characters
const containsPattern = (value: string): string => {
  const escaped = value.replace(/[\\%_]/g, "\\$&");

  return `%${escaped}%`;
};

// ==========================================
// EVENT REPOSITORY
// ==========================================

export class EventRepository {
  constructor(
    private readonly db: NodePgDatabase
  ) {}

  // ========================================
  // CREATE EVENT
  // ========================================

  async createEvent(
    input: CreateEventData
  ): Promise<Event> {
    const [event] = await this.db
      .insert(events)
      .values(input)
      .returning();

    if (!event) {
      throw new Error("Failed to create event");
    }

    return event;
  }

  // ========================================
  // FIND BY ID
  // ========================================

  async findById(
    id: string
  ): Promise<Event | null> {
    const [event] = await this.db
      .select()
      .from(events)
      .where(eq(events.id, id))
      .limit(1);

    return event ?? null;
  }

  // ========================================
  // FIND BY EVENT CODE
  // ========================================

  async findByEventCode(
    eventCode: string
  ): Promise<Event | null> {
    const [event] = await this.db
      .select()
      .from(events)
      .where(eq(events.event_code, eventCode))
      .limit(1);

    return event ?? null;
  }

  // ========================================
  // FIND UPCOMING EVENTS
  // ========================================

  async findUpcomingEvents(): Promise<Event[]> {
    return this.db
      .select()
      .from(events)
      .where(
        gt(events.event_date, new Date())
      )
      .orderBy(
        asc(events.event_date),
        asc(events.id)
      );
  }

  // ========================================
  // UPDATE EVENT
  // ========================================

  async updateEvent(
    id: string,
    input: UpdateEventData
  ): Promise<Event | null> {
    const [event] = await this.db
      .update(events)
      .set({
        ...input,
        updated_at: new Date(),
      })
      .where(eq(events.id, id))
      .returning();

    return event ?? null;
  }

  // ========================================
  // DELETE EVENT
  // ========================================

  async deleteEvent(
    id: string
  ): Promise<boolean> {
    const [deleted] = await this.db
      .delete(events)
      .where(eq(events.id, id))
      .returning({
        id: events.id,
      });

    return deleted !== undefined;
  }

  // ========================================
  // SEARCH EVENTS
  // ========================================

  async searchEvents(
    filters: SearchEventInput
  ): Promise<Event[]> {
    const conditions: SQL[] = [
      gt(events.event_date, new Date()),
    ];

    // Name filter
    if (filters.name !== undefined) {
      conditions.push(
        ilike(
          events.name,
          containsPattern(filters.name)
        )
      );
    }

    // Venue filter
    if (filters.venue !== undefined) {
      conditions.push(
        ilike(
          events.venue,
          containsPattern(filters.venue)
        )
      );
    }

    // Category filter
    if (filters.category !== undefined) {
      conditions.push(
        ilike(
          events.category,
          containsPattern(filters.category)
        )
      );
    }

    // Start date filter
    if (filters.startDate !== undefined) {
      const startDate = new Date(
        `${filters.startDate}T00:00:00.000Z`
      );

      conditions.push(
        gte(events.event_date, startDate)
      );
    }

    // End date filter
    if (filters.endDate !== undefined) {
      const nextDay = new Date(
        `${filters.endDate}T00:00:00.000Z`
      );

      nextDay.setUTCDate(
        nextDay.getUTCDate() + 1
      );

      conditions.push(
        lt(events.event_date, nextDay)
      );
    }

    // Minimum price filter
    if (filters.minPrice !== undefined) {
      conditions.push(
        gte(
          events.ticket_price,
          filters.minPrice.toFixed(2)
        )
      );
    }

    // Maximum price filter
    if (filters.maxPrice !== undefined) {
      conditions.push(
        lte(
          events.ticket_price,
          filters.maxPrice.toFixed(2)
        )
      );
    }

    // Combine all filters
    return this.db
      .select()
      .from(events)
      .where(and(...conditions))
      .orderBy(
        asc(events.event_date),
        asc(events.id)
      );
  }

  // ========================================
  // ADD SEATS
  // ========================================

  async addSeats(
    id: string,
    seats: number
  ): Promise<Event | null> {
    const [event] = await this.db
      .update(events)
      .set({
        available_seats: sql<number>`
          ${events.available_seats} + ${seats}
        `,

        updated_at: new Date(),
      })
      .where(eq(events.id, id))
      .returning();

    return event ?? null;
  }
}