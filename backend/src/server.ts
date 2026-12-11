import "dotenv/config";

import { createApp } from "./app.js";
import { validateEnv } from "./config/env.js";

import {
  getDatabaseUrl,
  createDatabase,
  checkDatabaseConnection,
  closeDatabase,
} from "./db/index.js";

const startServer = async (): Promise<void> => {
  // 1. Validate environment variables
  const env = validateEnv(process.env);

  // 2. Select the appropriate database URL
  const databaseUrl = getDatabaseUrl(env);

  // 3. Initialize PostgreSQL pool and Drizzle
  const { pool } = createDatabase(databaseUrl);

  try {
    // 4. Verify database connectivity
    await checkDatabaseConnection(pool);

    console.log("PostgreSQL connected successfully");

    // 5. Create Express application
    const app = createApp(env.CLIENT_URL);

    // 6. Start HTTP server
    const server = app.listen(env.PORT, () => {
      console.log(`Server running on http://localhost:${env.PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
    });

    // 7. Handle HTTP server startup errors
    server.once("error", async (error) => {
      console.error("HTTP server error:", error);

      try {
        await closeDatabase(pool);
      } finally {
        process.exit(1);
      }
    });

  } catch (error) {
    // Release database resources if startup fails
    await closeDatabase(pool);

    throw error;
  }
};

// 8. Start the application and handle startup failures
startServer().catch((error: unknown) => {
  console.error("Failed to start server:", error);

  process.exit(1);
});