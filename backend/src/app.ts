import express, { type Express } from "express";
import cors from "cors";

export const createApp = (clientUrl: string): Express => {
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

  return app;
};