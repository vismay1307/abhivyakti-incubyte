import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
} from "vitest";

import { eq, like } from "drizzle-orm";

import { env } from "../../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../../src/db/index.js";

import { users } from "../../../src/db/schema/users.js";

import { UserRepository } from "../../../src/repositories/user.repository.js";

describe("User Repository", () => {
  let database: ReturnType<typeof createDatabase>;
  let userRepository: UserRepository;

  const validUser = {
    full_name: "Test User",
    email: "repo-test-user@example.com",
    password_hash: "test-password-hash",
  };

  // Connect to test database
  beforeAll(() => {
    if (env.NODE_ENV !== "test") {
      throw new Error("Tests must run in test environment");
    }

    if (!env.TEST_DATABASE_URL) {
      throw new Error("TEST_DATABASE_URL is required");
    }

    if (env.TEST_DATABASE_URL === env.DATABASE_URL) {
      throw new Error(
        "Test database must be different from development database"
      );
    }

    database = createDatabase(env.TEST_DATABASE_URL);

    userRepository = new UserRepository(database.db);
  });

  // Clean repository test data before each test
  beforeEach(async () => {
    await database.db
      .delete(users)
      .where(like(users.email, "repo-test-%@example.com"));
  });

  // Clean up and close database connection
  afterAll(async () => {
    if (database) {
      try {
        await database.db
          .delete(users)
          .where(like(users.email, "repo-test-%@example.com"));
      } finally {
        await closeDatabase(database.pool);
      }
    }
  });

  describe("createUser", () => {
    it("should create a new user", async () => {
      const user = await userRepository.createUser(validUser);

      expect(user.full_name).toBe(validUser.full_name);
      expect(user.email).toBe(validUser.email);
    });

    it("should persist the user in the database", async () => {
      const createdUser =
        await userRepository.createUser(validUser);

      const [storedUser] = await database.db
        .select()
        .from(users)
        .where(eq(users.id, createdUser.id));

      expect(storedUser).toBeDefined();
      expect(storedUser?.email).toBe(validUser.email);
      expect(storedUser?.full_name).toBe(validUser.full_name);
    });

    it("should generate a valid UUID for the user", async () => {
      const user = await userRepository.createUser(validUser);

      expect(user.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      );
    });

    it("should assign customer as the default role", async () => {
      const user = await userRepository.createUser(validUser);

      expect(user.role).toBe("customer");
    });

    it("should store the provided password hash", async () => {
      const user = await userRepository.createUser(validUser);

      expect(user.password_hash).toBe(validUser.password_hash);
    });

    it("should automatically generate timestamps", async () => {
      const user = await userRepository.createUser(validUser);

      expect(user.created_at).toBeInstanceOf(Date);
      expect(user.updated_at).toBeInstanceOf(Date);
    });

    it("should reject duplicate email addresses", async () => {
      await userRepository.createUser(validUser);

      await expect(
        userRepository.createUser({
          ...validUser,
          full_name: "Another User",
        })
      ).rejects.toThrow();

      const storedUsers = await database.db
        .select()
        .from(users)
        .where(eq(users.email, validUser.email));

      expect(storedUsers).toHaveLength(1);
    });
  });

  describe("findByEmail", () => {
    it("should return an existing user by email", async () => {
      const createdUser =
        await userRepository.createUser(validUser);

      const foundUser = await userRepository.findByEmail(
        validUser.email
      );

      expect(foundUser).not.toBeNull();
      expect(foundUser?.id).toBe(createdUser.id);
      expect(foundUser?.email).toBe(validUser.email);
    });

    it("should return null when the user does not exist", async () => {
      const user = await userRepository.findByEmail(
        "repo-test-nonexistent@example.com"
      );

      expect(user).toBeNull();
    });
  });
});