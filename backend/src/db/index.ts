import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import type { Env } from "../config/env.js";

// 1. Select database URL based on the environment
export const getDatabaseUrl = (env: Env): string => {
  if (env.NODE_ENV === "test") {
    if (!env.TEST_DATABASE_URL) {
      throw new Error("TEST_DATABASE_URL is required in test environment");
    }

    return env.TEST_DATABASE_URL;
  }

  return env.DATABASE_URL;
};

// 2. Create PostgreSQL connection pool and Drizzle instance
export const createDatabase = (connectionString: string) => {
  const pool = new Pool({
    connectionString,
    connectionTimeoutMillis: 5000,
  });

  const db = drizzle(pool);

  return { pool, db };
};

// 3. Verify database connectivity
export const checkDatabaseConnection = async (
  pool: Pool
): Promise<void> => {
  await pool.query("SELECT 1");
};

// 4. Close the database connection pool
export const closeDatabase = async (
  pool: Pool
): Promise<void> => {
  await pool.end();
};