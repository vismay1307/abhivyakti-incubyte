import express, { type Express } from "express";
import cors from "cors";

import type {
  NodePgDatabase,
} from "drizzle-orm/node-postgres";

// Authentication
import {
  UserRepository,
} from "./repositories/user.repository.js";

import {
  AuthService,
} from "./services/auth.service.js";

import {
  AuthController,
} from "./controllers/auth.controllers.js";

import {
  createAuthRouter,
} from "./routes/auth.routes.js";

// Event management
import {
  EventRepository,
} from "./repositories/event.repository.js";

import {
  EventService,
} from "./services/event.service.js";

import {
  EventController,
} from "./controllers/event.controllers.js";

import {
  createEventRouter,
} from "./routes/event.routes.js";

// Error handling
import {
  AppError,
} from "./errors/app-error.js";

import {
  errorHandler,
} from "./middleware/error-handler.js";

export const createApp = (
  clientUrl: string,
  configureRoutes?: (app: Express) => void,
  db?: NodePgDatabase
): Express => {
  const app = express();

  app.use(
    cors({
      origin: (origin, callback) => {
        callback(
          null,
          !origin || origin === clientUrl
        );
      },
    })
  );

  app.use(express.json());

  // Health endpoint
  app.get("/health", (_req, res) => {
    res.status(200).json({
      success: true,
    });
  });

  if (db) {
    // Authentication dependencies
    const userRepository = new UserRepository(db);

    const authService = new AuthService(
      userRepository
    );

    const authController = new AuthController(
      authService
    );

    app.use(
      "/api/auth",
      createAuthRouter(authController)
    );

    // Event management dependencies
    const eventRepository = new EventRepository(db);

    const eventService = new EventService(
      eventRepository
    );

    const eventController = new EventController(
      eventService
    );

    app.use(
      "/api/events",
      createEventRouter(eventController)
    );
  }

  // Optional routes used by tests
  configureRoutes?.(app);

  // Unknown routes
  app.use((_req, _res, next) => {
    next(
      new AppError(
        404,
        "NOT_FOUND",
        "Route not found"
      )
    );
  });

  // Centralized error handler
  app.use(errorHandler);

  return app;
};