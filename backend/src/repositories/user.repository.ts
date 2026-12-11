import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import type { users } from "../db/schema/users.js";

// Type representing a complete database user
export type User = typeof users.$inferSelect;

// Only the fields required to create a customer
export type CreateUserInput = Pick<
  typeof users.$inferInsert,
  "name" | "email" | "passwordHash"
>;

export class UserRepository {
  constructor(_db: NodePgDatabase) {}

  async createUser(
    _input: CreateUserInput
  ): Promise<User> {
    throw new Error("Not implemented");
  }

  async findByEmail(
    _email: string
  ): Promise<User | null> {
    throw new Error("Not implemented");
  }
}