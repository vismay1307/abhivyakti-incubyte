import {
  pgTable,
  pgEnum,
  uuid,
  integer,
  numeric,
  timestamp,
  check,
  index,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";
import { users } from "./users.js";
import { events } from "./events.js";

export const bookingStatusEnum = pgEnum(
  "booking_status",
  ["confirmed", "cancelled"]
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    user_id: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "restrict",
      }),

    event_id: uuid("event_id")
      .notNull()
      .references(() => events.id, {
        onDelete: "restrict",
      }),

    tickets: integer("tickets").notNull(),

    total_price: numeric("total_price", {
      precision: 22,
      scale: 2,
    }).notNull(),

    status: bookingStatusEnum("status")
      .default("confirmed")
      .notNull(),

    booking_date: timestamp("booking_date", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    cancelled_at: timestamp("cancelled_at", {
      withTimezone: true,
    }),

    updated_at: timestamp("updated_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },

  (table) => [
    check(
      "bookings_tickets_positive",
      sql`${table.tickets} > 0`
    ),

    check(
      "bookings_total_price_non_negative",
      sql`${table.total_price} >= 0`
    ),

    index("bookings_user_id_idx").on(table.user_id),

    index("bookings_event_id_idx").on(table.event_id),
  ]
);