import express, { type Express } from "express";
import cors from "cors";

import type {
  NodePgDatabase,
} from "drizzle-orm/node-postgres";

// Authentication
import { UserRepository } from "./repositories/user.repository.js";
import { AuthService } from "./services/auth.service.js";
import { AuthController } from "./controllers/auth.controllers.js";
import { createAuthRouter } from "./routes/auth.routes.js";
import { createAuthenticate } from "./middleware/auth.middleware.js";
import { PasswordResetTokenRepository } from "./repositories/password-reset-token.repository.js";
import { PasswordResetService } from "./services/password-reset.service.js";
import { EmailService } from "./services/email.service.js";

// Event Management
import { EventRepository } from "./repositories/event.repository.js";
import { EventService } from "./services/event.service.js";
import { EventController } from "./controllers/event.controllers.js";
import { createEventRouter } from "./routes/event.routes.js";

// Booking Creation
import { PostgresBookingTransactionManager } from "./repositories/booking.transaction.js";
import { BookingService } from "./services/booking.service.js";
import { BookingController } from "./controllers/booking.controllers.js";

// Booking History
import { BookingRepository } from "./repositories/booking.repository.js";
import { BookingHistoryService } from "./services/booking-history.service.js";

// Booking Cancellation
import { PostgresCancellationTransactionManager } from "./repositories/cancellation.transaction.js";
import { CancellationService } from "./services/cancellation.service.js";

// Booking Management
import { BookingsController } from "./controllers/bookings.controllers.js";
import { createBookingRouter } from "./routes/booking.routes.js";

// Error Handling
import { AppError } from "./errors/app-error.js";
import { errorHandler } from "./middleware/error-handler.js";

export const createApp = (
  clientUrl: string,
  configureRoutes?: (app: Express) => void,
  db?: NodePgDatabase
): Express => {
  const app = express();

  // CORS Configuration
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

  // Health Endpoint
  app.get("/health", (_req, res) => {
    res.status(200).json({
      success: true,
    });
  });

  if (db) {
    // ==========================================
    // Authentication
    // ==========================================

    const userRepository = new UserRepository(db);
    const authenticate = createAuthenticate(userRepository);

    const authService = new AuthService(
      userRepository
    );

    const passwordResetService = new PasswordResetService(
      userRepository,
      new PasswordResetTokenRepository(db),
      new EmailService(),
      clientUrl
    );

    const authController = new AuthController(
      authService,
      passwordResetService
    );

    app.use(
      "/api/auth",
      createAuthRouter(authController, authenticate)
    );

    // ==========================================
    // Event Management
    // ==========================================

    const eventRepository = new EventRepository(db);

    const eventService = new EventService(
      eventRepository
    );

    const eventController = new EventController(
      eventService
    );

    // ==========================================
    // Booking Creation
    // ==========================================

    const bookingTransactionManager =
      new PostgresBookingTransactionManager(db);

    const bookingService = new BookingService(
      bookingTransactionManager
    );

    const bookingController = new BookingController(
      bookingService
    );

    app.use(
      "/api/events",
      createEventRouter(
        eventController,
        bookingController,
        authenticate
      )
    );

    // ==========================================
    // Booking History
    // ==========================================

    const bookingRepository =
      new BookingRepository(db);

    const bookingHistoryService =
      new BookingHistoryService(bookingRepository);

    // ==========================================
    // Booking Cancellation
    // ==========================================

    const cancellationTransactionManager =
      new PostgresCancellationTransactionManager(db);

    const cancellationService =
      new CancellationService(
        cancellationTransactionManager
      );

    // ==========================================
    // Booking Management Routes
    // ==========================================

    const bookingsController =
      new BookingsController(
        bookingHistoryService,
        cancellationService
      );

    app.use(
      "/api/bookings",
      createBookingRouter(bookingsController, authenticate)
    );
  }

  // Optional Routes Used by Tests
  configureRoutes?.(app);

  // Unknown Routes
  app.use((_req, _res, next) => {
    next(
      new AppError(
        404,
        "NOT_FOUND",
        "Route not found"
      )
    );
  });

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
};
