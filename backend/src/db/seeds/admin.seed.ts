import { eq } from "drizzle-orm";

import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import { users } from "../schema/users.js";

import { hashPassword } from "../../utils/password.js";

import {
  registerSchema,
  type RegisterInput,
} from "../../validators/auth.validators.js";

export const seedAdmin = async (
  db: NodePgDatabase,
  input: RegisterInput
): Promise<void> => {
  // Reuse existing registration validation
  const validated = registerSchema.parse(input);

  // Check whether account already exists
  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, validated.email))
    .limit(1);

  if (existingUser) {
    if (existingUser.role !== "admin") {
      throw new Error(
        "Cannot create admin: email belongs to a customer"
      );
    }

    // Admin already exists
    return;
  }

  // Hash admin password
  const passwordHash = await hashPassword(
    validated.password
  );

  // Insert admin safely
  const [createdAdmin] = await db
    .insert(users)
    .values({
      full_name: validated.name,
      email: validated.email,
      password_hash: passwordHash,
      email_verified_at: new Date(),
      role: "admin",
    })
    .onConflictDoNothing({
      target: users.email,
    })
    .returning();

  if (createdAdmin) {
    return;
  }

  // Handle concurrent insert conflicts safely
  const [conflictingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, validated.email))
    .limit(1);

  if (conflictingUser?.role !== "admin") {
    throw new Error(
      "Cannot create admin: conflicting customer or missing account"
    );
  }
};
