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
  _db?: NodePgDatabase
): Express => {
  const app = express();

  // Existing CORS middleware
  app.use(
    cors({
      origin: (origin, callback) => {
        callback(null, !origin || origin === clientUrl);
      },
    })
  );

  // JSON request parsing
  app.use(express.json());

  // Health endpoint
  app.get("/health", (_req, res) => {
    res.status(200).json({
      success: true,
    });
  });

  // Authentication module
  if (db) {
    const userRepository = new UserRepository(db);

    const authService = new AuthService(userRepository);

    const authController = new AuthController(authService);

    app.use("/api/auth", createAuthRouter(authController));
  }

  // Keep your existing not-found middleware here

  // Keep your existing centralized error handler here

  return app;
};
