import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "vitest";

import { sql } from "drizzle-orm";

import {
  createDatabase,
  checkDatabaseConnection,
  closeDatabase,
} from "../../../src/db/index.js";

describe("PostgreSQL Database Integration", () => {
  let database: ReturnType<typeof createDatabase>;

  beforeAll(() => {
    // Never run integration tests against the development database
    if (process.env.NODE_ENV !== "test") {
      throw new Error("NODE_ENV must be test");
    }

    const testDatabaseUrl = process.env.TEST_DATABASE_URL;

    if (!testDatabaseUrl) {
      throw new Error("TEST_DATABASE_URL is required");
    }

    if (testDatabaseUrl === process.env.DATABASE_URL) {
      throw new Error(
        "Test and development databases must be different"
      );
    }

    database = createDatabase(testDatabaseUrl);
  });

  afterAll(async () => {
    // Close the shared connection pool after all tests
    if (database) {
      await closeDatabase(database.pool);
    }
  });

  // 1. PostgreSQL connectivity
  it("should successfully connect to PostgreSQL", async () => {
    await expect(
      checkDatabaseConnection(database.pool)
    ).resolves.not.toThrow();
  });

  // 2. Execute a query using pg.Pool
  it("should execute SELECT 1 using PostgreSQL pool", async () => {
    const result = await database.pool.query(
      "SELECT 1 AS result"
    );

    expect(result.rows).toEqual([{ result: 1 }]);
  });

  // 3. Execute a query using Drizzle ORM
  it("should execute SELECT 1 using Drizzle ORM", async () => {
    const result = await database.db.execute(
      sql`SELECT 1 AS result`
    );

    expect(result.rows).toEqual([{ result: 1 }]);
  });

  // 4. Invalid database connection
  it("should reject an invalid database connection", async () => {
    const invalidDatabase = createDatabase(
      "postgresql://invalid:invalid@127.0.0.1:1/invalid_db"
    );

    try {
      await expect(
        checkDatabaseConnection(invalidDatabase.pool)
      ).rejects.toThrow();
    } finally {
      // Always release resources, even if the test fails
      await closeDatabase(invalidDatabase.pool);
    }
  });

  // 5. Connection pool cleanup
  it("should close the PostgreSQL connection pool", async () => {
    const temporaryDatabase = createDatabase(
      process.env.TEST_DATABASE_URL!
    );

    try {
      // Establish a real connection before closing the pool
      await temporaryDatabase.pool.query("SELECT 1");
    } finally {
      await closeDatabase(temporaryDatabase.pool);
    }

    // Verify that the pool no longer accepts queries
    await expect(
      temporaryDatabase.pool.query("SELECT 1")
    ).rejects.toThrow(/end/i);
  });
});