import {
  index,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { users } from "./users.js";

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    user_id: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    token_hash: varchar("token_hash", { length: 64 })
      .notNull()
      .unique(),

    expires_at: timestamp("expires_at", { withTimezone: true })
      .notNull(),

    used_at: timestamp("used_at", { withTimezone: true }),

    created_at: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("password_reset_tokens_user_id_idx").on(table.user_id),
    index("password_reset_tokens_expires_at_idx").on(table.expires_at),
  ]
);
