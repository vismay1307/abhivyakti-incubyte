import express, { type Express } from "express";
import cors from "cors";

import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import { UserRepository } from "./repositories/user.repository.js";
import { AuthService } from "./services/auth.service.js";
import { AuthController } from "./controllers/auth.controllers.js";
import { createAuthRouter } from "./routes/auth.routes.js";

import { AppError } from "./errors/app-error.js";
import { errorHandler } from "./middleware/error-handler.js";

export const createApp = (
  clientUrl: string,
  configureRoutes?: (app: Express) => void,
  db?: NodePgDatabase
): Express => {
  const app = express();

  // 1. Configure CORS
  app.use(
    cors({
      origin: (origin, callback) => {
        callback(null, !origin || origin === clientUrl);
      },
    })
  );

  // 2. Parse JSON request bodies
  app.use(express.json());

  // 3. Health endpoint
  app.get("/health", (_req, res) => {
    res.status(200).json({
      success: true,
    });
  });

  // 4. Initialize authentication module
  if (db) {
    const userRepository = new UserRepository(db);

    const authService = new AuthService(userRepository);

    const authController = new AuthController(authService);

    app.use(
      "/api/auth",
      createAuthRouter(authController)
    );
  }

  // 5. Preserve existing custom route configuration
  configureRoutes?.(app);

  // 6. Handle unknown routes
  app.use((_req, _res, next) => {
    next(
      new AppError(404, "NOT_FOUND", "Route not found")
    );
  });

  // 7. Centralized error handling
  app.use(errorHandler);

  return app;
};