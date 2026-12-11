import express, { type Express } from "express";
import cors from "cors";

import { AppError } from "./errors/app-error.js";
import { errorHandler } from "./middleware/error-handler.js";

export const createApp = (
  clientUrl: string,
  registerRoutes?: (app: Express) => void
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

  // 2. Parse incoming JSON request bodies
  app.use(express.json());

  // 3. Health check endpoint
  app.get("/health", (_req, res) => {
    res.status(200).json({
      success: true,
    });
  });

  registerRoutes?.(app);

  // 4. Convert unmatched routes into the shared API error response
  app.use((_req, _res, next) => {
    next(new AppError(404, "NOT_FOUND", "Route not found"));
  });

  // 5. Handle application, validation, parsing, and unexpected errors
  app.use(errorHandler);

  return app;
};
