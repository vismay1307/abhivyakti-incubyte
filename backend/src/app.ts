import express, { type Express } from "express";
import cors from "cors";

import type { NodePgDatabase } from "drizzle-orm/node-postgres";

// Authentication
import { UserRepository } from "./repositories/user.repository.js";
import { AuthService } from "./services/auth.service.js";
import { AuthController } from "./controllers/auth.controllers.js";
import { createAuthRouter } from "./routes/auth.routes.js";
import { BookingRepository } from "./repositories/booking.repository.js";

import { BookingHistoryService } from "./services/booking-history.service.js";

import { BookingsController } from "./controllers/bookings.controllers.js";

import { createBookingRouter } from "./routes/booking.routes.js";
// Event Management
import { EventRepository } from "./repositories/event.repository.js";
import { EventService } from "./services/event.service.js";
import { EventController } from "./controllers/event.controllers.js";
import { createEventRouter } from "./routes/event.routes.js";

// Booking Management
import { PostgresBookingTransactionManager } from "./repositories/booking.transaction.js";
import { BookingService } from "./services/booking.service.js";
import { BookingController } from "./controllers/booking.controllers.js";

// Error Handling
import { AppError } from "./errors/app-error.js";
import { errorHandler } from "./middleware/error-handler.js";

export const createApp = (
  clientUrl: string,
  configureRoutes?: (app: Express) => void,
  db?: NodePgDatabase
): Express => {
  const app = express();

  // CORS configuration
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

  // Parse JSON request bodies
  app.use(express.json());

  // Health endpoint
  app.get("/health", (_req, res) => {
    res.status(200).json({
      success: true,
    });
  });

  if (db) {
    // ==========================================
    // Authentication Dependencies
    // ==========================================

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

    // ==========================================
    // Event Management Dependencies
    // ==========================================

    const eventRepository = new EventRepository(db);

    const eventService = new EventService(
      eventRepository
    );

    const eventController = new EventController(
      eventService
    );

    // ==========================================
    // Booking Management Dependencies
    // ==========================================

    const bookingTransactionManager =
      new PostgresBookingTransactionManager(db);

    const bookingService = new BookingService(
      bookingTransactionManager
    );

    const bookingController = new BookingController(
      bookingService
    );

    // Booking History Dependencies
    const bookingRepository = new BookingRepository(db);

    const bookingHistoryService =
      new BookingHistoryService(bookingRepository);

    const bookingsController =
      new BookingsController(bookingHistoryService);

    // ==========================================
    // Event and Booking Routes
    // ==========================================

    // Booking Management Routes
    app.use(
      "/api/bookings",
      createBookingRouter(bookingsController)
    );

    app.use(
      "/api/events",
      createEventRouter(
        eventController,
        bookingController
      )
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