import { eq } from "drizzle-orm";

import type {
  NodePgDatabase,
} from "drizzle-orm/node-postgres";

import { users } from "../db/schema/users.js";

// Complete database user type
export type User = typeof users.$inferSelect;

// Required fields for creating a user
export type CreateUserInput = Pick<
  typeof users.$inferInsert,
  "full_name" | "email" | "password_hash"
>;

export class UserRepository {
  constructor(
    private readonly db: NodePgDatabase
  ) {}

  // Insert a new user into PostgreSQL
  async createUser(
    input: CreateUserInput
  ): Promise<User> {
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

  // Find an existing user by email
  async findByEmail(
    email: string
  ): Promise<User | null> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    return user ?? null;
  }

  async findById(id: string): Promise<User | null> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return user ?? null;
  }
}
