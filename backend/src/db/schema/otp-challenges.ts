import { index, pgEnum, pgTable, timestamp, uuid, varchar, integer } from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const otpPurposeEnum = pgEnum("otp_purpose", ["registration", "login", "password_reset"]);

export const otpChallenges = pgTable("otp_challenges", {
  id: uuid("id").defaultRandom().primaryKey(),
  user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  otp_hash: varchar("otp_hash", { length: 64 }).notNull(),
  purpose: otpPurposeEnum("purpose").notNull(),
  expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
  failed_attempts: integer("failed_attempts").notNull().default(0),
  consumed_at: timestamp("consumed_at", { withTimezone: true }),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("otp_challenges_user_id_idx").on(table.user_id),
  index("otp_challenges_expires_at_idx").on(table.expires_at),
]);
