import { env } from "../../config/index.js";

import {
  createDatabase,
  getDatabaseUrl,
  closeDatabase,
} from "../index.js";

import { seedAdmin } from "./admin.seed.js";

const run = async (): Promise<void> => {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required"
    );
  }

  const database = createDatabase(
    getDatabaseUrl(env)
  );

  try {
    await seedAdmin(database.db, {
      name,
      email,
      password,
    });

    console.log("Admin account is ready");
  } finally {
    await closeDatabase(database.pool);
  }
};

run().catch((error: unknown) => {
  console.error(
    "Admin seed failed:",
    error instanceof Error
      ? error.message
      : "Unknown error"
  );

  process.exitCode = 1;
});