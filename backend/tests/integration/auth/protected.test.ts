import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "vitest";

import request from "supertest";
import jwt from "jsonwebtoken";

import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";

import type { Express } from "express";

import { createApp } from "../../../src/app.js";
import { env } from "../../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../../src/db/index.js";

import { users } from "../../../src/db/schema/users.js";

import { generateToken } from "../../../src/utils/jwt.js";
import { hashPassword } from "../../../src/utils/password.js";

import { authenticate } from "../../../src/middleware/auth.middleware.js";
import { requireRole } from "../../../src/middleware/role.middleware.js";

describe("Protected Routes", () => {
  let app: Express;

  let database: ReturnType<typeof createDatabase>;

  // Generate valid and unique PostgreSQL UUIDs.
  const customer = {
    id: randomUUID(),
    name: "Test Customer",
    email: `customer-${randomUUID()}@example.com`,
    role: "customer" as const,
  };

  const admin = {
    id: randomUUID(),
    name: "Test Admin",
    email: `admin-${randomUUID()}@example.com`,
    role: "admin" as const,
  };

  let customerToken: string;
  let adminToken: string;

  beforeAll(async () => {
    // Prevent accidental usage of the development database.
    if (
      env.NODE_ENV !== "test" ||
      !env.TEST_DATABASE_URL ||
      env.TEST_DATABASE_URL === env.DATABASE_URL
    ) {
      throw new Error("Isolated test database required");
    }

    database = createDatabase(env.TEST_DATABASE_URL);

    const passwordHash = await hashPassword(
      "TestPassword123!"
    );

    // Create actual customer and admin accounts.
    await database.db.insert(users).values([
      {
        id: customer.id,
        full_name: customer.name,
        email: customer.email,
        password_hash: passwordHash,
        role: customer.role,
        email_verified_at: new Date(),
        token_version: 0,
      },
      {
        id: admin.id,
        full_name: admin.name,
        email: admin.email,
        password_hash: passwordHash,
        role: admin.role,
        email_verified_at: new Date(),
        token_version: 0,
      },
    ]);

    // Generate JWTs using actual database user IDs.
    customerToken = generateToken({
      userId: customer.id,
      role: customer.role,
      sessionVersion: 0,
    });

    adminToken = generateToken({
      userId: admin.id,
      role: admin.role,
      sessionVersion: 0,
    });

    app = createApp(
      env.CLIENT_URL,
      (testApp) => {
        // Test-only admin route.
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
      try {
        // Delete only users created by this test suite.
        await database.db
          .delete(users)
          .where(
            inArray(users.id, [
              customer.id,
              admin.id,
            ])
          );
      } finally {
        await closeDatabase(database.pool);
      }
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
      {
        userId: customer.id,
        role: customer.role,
        sessionVersion: 0,
      },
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