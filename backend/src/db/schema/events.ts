import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  numeric,
  integer,
  check,
  index,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

export const events = pgTable(
  "events",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    event_code: varchar("event_code", {
      length: 50,
    })
      .notNull()
      .unique(),

    name: varchar("name", {
      length: 255,
    }).notNull(),

    venue: varchar("venue", {
      length: 255,
    }).notNull(),

    category: varchar("category", {
      length: 100,
    }).notNull(),

    event_date: timestamp("event_date", {
      withTimezone: true,
    }).notNull(),

    ticket_price: numeric("ticket_price", {
      precision: 12,
      scale: 2,
    }).notNull(),

    available_seats: integer("available_seats")
      .notNull(),

    created_at: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    updated_at: timestamp("updated_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },

  (table) => [
    check(
      "events_ticket_price_non_negative",
      sql`${table.ticket_price} >= 0`
    ),

    check(
      "events_available_seats_non_negative",
      sql`${table.available_seats} >= 0`
    ),

    index("events_event_date_idx").on(
      table.event_date
    ),
  ]
);