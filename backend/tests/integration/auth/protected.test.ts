import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "vitest";

import request from "supertest";

import jwt from "jsonwebtoken";

import type { Express } from "express";

import { createApp } from "../../../src/app.js";

import { env } from "../../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../../src/db/index.js";

import { generateToken } from "../../../src/utils/jwt.js";

import { authenticate } from "../../../src/middleware/auth.middleware.js";

import { requireRole } from "../../../src/middleware/role.middleware.js";

describe("Protected Routes", () => {
  let app: Express;

  let database: ReturnType<typeof createDatabase>;

  const customer = {
    userId: "customer-123",
    role: "customer" as const,
  };

  const admin = {
    userId: "admin-123",
    role: "admin" as const,
  };

  const customerToken = generateToken(customer);
  const adminToken = generateToken(admin);

  beforeAll(() => {
    if (
      env.NODE_ENV !== "test" ||
      !env.TEST_DATABASE_URL ||
      env.TEST_DATABASE_URL === env.DATABASE_URL
    ) {
      throw new Error("Isolated test database required");
    }

    database = createDatabase(env.TEST_DATABASE_URL);

    app = createApp(
      env.CLIENT_URL,
      (testApp) => {
        // Test-only admin route
        testApp.get(
          "/test/admin",
          authenticate,
          requireRole("admin"),
          (_req, res) => {
            res.status(200).json({
              success: true,
            });
          }
        );
      },
      database.db
    );
  });

  afterAll(async () => {
    if (database) {
      await closeDatabase(database.pool);
    }
  });

  it("should reject requests without token", async () => {
    const response = await request(app)
      .get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("should reject invalid tokens", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("should reject expired tokens", async () => {
    const expiredToken = jwt.sign(
      customer,
      env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: -1,
      }
    );

    const response = await request(app)
      .get("/api/auth/me")
      .set(
        "Authorization",
        `Bearer ${expiredToken}`
      );

    expect(response.status).toBe(401);
  });

  it("should return authenticated customer identity", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set(
        "Authorization",
        `Bearer ${customerToken}`
      );

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      data: customer,
    });
  });

  it("should return authenticated admin identity", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      );

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      data: admin,
    });
  });

  it("should reject unauthenticated admin route access", async () => {
    const response = await request(app)
      .get("/test/admin");

    expect(response.status).toBe(401);
  });

  it("should reject customer from admin routes", async () => {
    const response = await request(app)
      .get("/test/admin")
      .set(
        "Authorization",
        `Bearer ${customerToken}`
      );

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("should allow admin to access admin routes", async () => {
    const response = await request(app)
      .get("/test/admin")
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      );

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it("should not trust role supplied through query parameters", async () => {
    const response = await request(app)
      .get("/test/admin?role=admin")
      .set(
        "Authorization",
        `Bearer ${customerToken}`
      );

    expect(response.status).toBe(403);
  });
});
