import express, { type ErrorRequestHandler, type Express } from "express";
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { z } from "zod";

import { createApp } from "../../src/app.js";

type AppErrorFactory = (status: number, code: string, message: string) => Error;

let appErrorFactory: AppErrorFactory | undefined;
let centralizedErrorHandler: ErrorRequestHandler | undefined;

const createAppError = (status: number, code: string, message: string): Error => {
  if (appErrorFactory) {
    return appErrorFactory(status, code, message);
  }

  return Object.assign(new Error(message), { status, statusCode: status, code });
};

const createErrorTestApp = (): Express => {
  const app = express();

  app.use(express.json());

  app.get("/test/errors/:status", (req, _res, next) => {
    const status = Number(req.params.status);
    const errorDetails: Record<number, { code: string; message: string }> = {
      400: { code: "BAD_REQUEST", message: "Bad request" },
      401: { code: "UNAUTHORIZED", message: "Unauthorized" },
      403: { code: "FORBIDDEN", message: "Forbidden" },
      404: { code: "NOT_FOUND", message: "Not found" },
      409: { code: "CONFLICT", message: "Conflict" },
    };
    const details = errorDetails[status];

    if (!details) {
      next(new Error("Unsupported test status"));
      return;
    }

    next(createAppError(status, details.code, details.message));
  });

  app.post("/test/validation", (req, _res, next) => {
    const schema = z.object({ email: z.email() });

    try {
      schema.parse(req.body);
      next(new Error("Expected invalid test payload"));
    } catch (error) {
      next(error);
    }
  });

  app.get("/test/unexpected", () => {
    throw new Error("Sensitive database connection details");
  });

  app.use((_req, _res, next) => {
    next(createAppError(404, "NOT_FOUND", "Route not found"));
  });
  if (centralizedErrorHandler) {
    app.use(centralizedErrorHandler);
  }

  return app;
};

describe("Centralized Error Handling", () => {
  let app: Express;
  let productionApp: Express;

  beforeAll(async () => {
    try {
      const errors = await import("../../src/errors/app-error.js");
      appErrorFactory = (status, code, message) =>
        new errors.AppError(status, code, message);
    } catch {
      // Keep the RED suite runnable before the production error class exists.
    }

    try {
      const middleware = await import("../../src/middleware/error-handler.js");
      centralizedErrorHandler = middleware.errorHandler;
    } catch {
      // The absent middleware should surface as behavioral assertion failures.
    }

    app = createErrorTestApp();
    productionApp = createApp("http://localhost:5173");
  });

  it.each([
    [400, "BAD_REQUEST", "Bad request"],
    [401, "UNAUTHORIZED", "Unauthorized"],
    [403, "FORBIDDEN", "Forbidden"],
    [404, "NOT_FOUND", "Not found"],
    [409, "CONFLICT", "Conflict"],
  ])("returns a consistent response for HTTP %i errors", async (status, code, message) => {
    const response = await request(app).get(`/test/errors/${status}`);

    expect(response.status).toBe(status);
    expect(response.headers["content-type"]).toMatch(/application\/json/);
    expect(response.body).toEqual({
      success: false,
      error: { code, message },
    });
  });

  it("returns a consistent JSON response for an unknown production route", async () => {
    const response = await request(productionApp).get("/unknown-route");

    expect(response.status).toBe(404);
    expect(response.headers["content-type"]).toMatch(/application\/json/);
    expect(response.body).toEqual({
      success: false,
      error: { code: "NOT_FOUND", message: "Route not found" },
    });
  });

  it("returns a 400 validation response for Zod errors", async () => {
    const response = await request(app)
      .post("/test/validation")
      .send({ email: "not-an-email" });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Validation failed" },
    });
  });

  it("returns a 400 response for malformed JSON", async () => {
    const response = await request(app)
      .post("/test/validation")
      .set("Content-Type", "application/json")
      .send("{");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      error: { code: "MALFORMED_JSON", message: "Malformed JSON" },
    });
  });

  it("does not expose unexpected error details", async () => {
    const response = await request(app).get("/test/unexpected");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      error: { code: "INTERNAL_SERVER_ERROR", message: "Internal server error" },
    });
    expect(JSON.stringify(response.body)).not.toContain(
      "Sensitive database connection details"
    );
  });
});
