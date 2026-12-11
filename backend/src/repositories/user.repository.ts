import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import { users } from "../db/schema/users.js";

export type User = typeof users.$inferSelect;

export type CreateUserInput = Pick<
  typeof users.$inferInsert,
  "full_name" | "email" | "password_hash"
>;

export class UserRepository {
  constructor(private readonly db: NodePgDatabase) {}

  // Create a new user
  async createUser(input: CreateUserInput): Promise<User> {
    const [user] = await this.db
      .insert(users)
      .values({
        full_name: input.full_name,
        email: input.email,
        password_hash: input.password_hash,
      })
      .returning();

    if (!user) {
      throw new Error("Failed to create user");
    }

    return user;
  }

  // Find user by email
  async findByEmail(email: string): Promise<User | null> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    return user ?? null;
  }
}