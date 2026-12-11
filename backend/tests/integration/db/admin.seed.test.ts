import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";

import { eq } from "drizzle-orm";
import bcrypt from "bcrypt";

import { env } from "../../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../../src/db/index.js";

import { users } from "../../../src/db/schema/users.js";

import { seedAdmin } from "../../../src/db/seeds/admin.seed.js";

describe("Admin Seed", () => {
  let database: ReturnType<typeof createDatabase>;

  const input = {
    name: "Test Admin",
    email: "seed-test-admin@example.com",
    password: "AdminPassword123",
  };

  beforeAll(() => {
    if (env.NODE_ENV !== "test") {
      throw new Error("Tests must run in test environment");
    }

    if (!env.TEST_DATABASE_URL) {
      throw new Error("TEST_DATABASE_URL is required");
    }

    if (env.TEST_DATABASE_URL === env.DATABASE_URL) {
      throw new Error("Test database must be isolated");
    }

    database = createDatabase(env.TEST_DATABASE_URL);
  });

  beforeEach(async () => {
    await database.db
      .delete(users)
      .where(eq(users.email, input.email));
  });

  afterAll(async () => {
    if (!database) return;

    try {
      await database.db
        .delete(users)
        .where(eq(users.email, input.email));
    } finally {
      await closeDatabase(database.pool);
    }
  });

  it("should create an admin account", async () => {
    await seedAdmin(database.db, input);

    const [admin] = await database.db
      .select()
      .from(users)
      .where(eq(users.email, input.email));

    expect(admin).toBeDefined();

    expect(admin).toMatchObject({
      full_name: input.name,
      email: input.email,
      role: "admin",
    });
  });

  it("should securely hash the admin password", async () => {
    await seedAdmin(database.db, input);

    const [admin] = await database.db
      .select()
      .from(users)
      .where(eq(users.email, input.email));

    expect(admin!.password_hash).not.toBe(
      input.password
    );

    expect(
      await bcrypt.compare(
        input.password,
        admin!.password_hash
      )
    ).toBe(true);
  });

  it("should not create duplicate admin accounts", async () => {
    await seedAdmin(database.db, input);
    await seedAdmin(database.db, input);

    const records = await database.db
      .select()
      .from(users)
      .where(eq(users.email, input.email));

    expect(records).toHaveLength(1);
  });

  it("should not overwrite an existing admin password", async () => {
    await seedAdmin(database.db, input);

    await seedAdmin(database.db, {
      ...input,
      password: "DifferentPassword123",
    });

    const [admin] = await database.db
      .select()
      .from(users)
      .where(eq(users.email, input.email));

    expect(
      await bcrypt.compare(
        input.password,
        admin!.password_hash
      )
    ).toBe(true);
  });

  it("should not promote an existing customer to admin", async () => {
    await database.db.insert(users).values({
      full_name: "Existing Customer",
      email: input.email,
      password_hash: await bcrypt.hash(input.password, 12),
      role: "customer",
    });

    await expect(
      seedAdmin(database.db, input)
    ).rejects.toThrow(/customer/i);

    const [user] = await database.db
      .select()
      .from(users)
      .where(eq(users.email, input.email));

    expect(user!.role).toBe("customer");
  });

  it("should normalize the admin email", async () => {
    await seedAdmin(database.db, {
      ...input,
      email: "  SEED-TEST-ADMIN@EXAMPLE.COM  ",
    });

    const [admin] = await database.db
      .select()
      .from(users)
      .where(eq(users.email, input.email));

    expect(admin!.email).toBe(input.email);
  });

  it("should reject invalid admin credentials", async () => {
    await expect(
      seedAdmin(database.db, {
        ...input,
        password: "123",
      })
    ).rejects.toThrow();

    const records = await database.db
      .select()
      .from(users)
      .where(eq(users.email, input.email));

    expect(records).toHaveLength(0);
  });

  it("should handle concurrent seed executions safely", async () => {
    await Promise.all([
      seedAdmin(database.db, input),
      seedAdmin(database.db, input),
    ]);

    const records = await database.db
      .select()
      .from(users)
      .where(eq(users.email, input.email));

    expect(records).toHaveLength(1);
    expect(records[0]!.role).toBe("admin");
  });
});