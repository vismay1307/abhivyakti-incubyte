import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  vi,
} from "vitest";

import request from "supertest";
import bcrypt from "bcrypt";

import { like } from "drizzle-orm";
import type { Express } from "express";

import { createApp } from "../../../src/app.js";
import { env } from "../../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../../src/db/index.js";

import { users } from "../../../src/db/schema/users.js";
import { verifyToken } from "../../../src/utils/jwt.js";

const { sendOtpEmailMock } = vi.hoisted(() => ({ sendOtpEmailMock: vi.fn() }));
vi.mock("../../../src/services/email.service.js", () => ({ EmailService: class { sendOtpEmail = sendOtpEmailMock; } }));

describe("POST /api/auth/login", () => {
  let app: Express;
  let database: ReturnType<typeof createDatabase>;

  const credentials = {
    email: "login-test-user@example.com",
    password: "Password123",
  };

  const adminCredentials = {
    email: "login-test-admin@example.com",
    password: "AdminPassword123",
  };

  const lastOtp = () => {
    const [sent] = sendOtpEmailMock.mock.calls.at(-1) ?? [];
    if (!sent) throw new Error("OTP email was not sent");
    return (sent as { otp: string }).otp;
  };

  beforeAll(async () => {
    // Ensure integration tests use the isolated test database
    if (env.NODE_ENV !== "test") {
      throw new Error("Tests must run in test environment");
    }

    if (!env.TEST_DATABASE_URL) {
      throw new Error("TEST_DATABASE_URL is required");
    }

    if (env.TEST_DATABASE_URL === env.DATABASE_URL) {
      throw new Error("Test database must be isolated");
    }

    database = createDatabase(env.TEST_DATABASE_URL);

    app = createApp(
      env.CLIENT_URL,
      undefined,
      database.db
    );

    await database.db
      .delete(users)
      .where(like(users.email, "login-test-%@example.com"));

  }, 15000);

  beforeEach(async () => {
    sendOtpEmailMock.mockReset().mockResolvedValue(undefined);
    app = createApp(env.CLIENT_URL, undefined, database.db);
    await database.db.delete(users).where(like(users.email, "login-test-%@example.com"));
    await database.db.insert(users).values([
      { full_name: "Login Test User", email: credentials.email, password_hash: await bcrypt.hash(credentials.password, 4), email_verified_at: new Date() },
      { full_name: "Login Test Admin", email: adminCredentials.email, password_hash: await bcrypt.hash(adminCredentials.password, 4), email_verified_at: new Date(), role: "admin" },
    ]);
  });

  afterAll(async () => {
    if (!database) return;

    try {
      await database.db
        .delete(users)
        .where(like(users.email, "login-test-%@example.com"));
    } finally {
      await closeDatabase(database.pool);
    }
  });

  it("should login successfully with valid credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send(credentials);

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      message: "Verification code sent",
      data: {
        challengeId: expect.any(String),
        email: credentials.email,
        purpose: "login",
      },
    });
  });

  it("should return a valid JWT token", async () => {
    const challenge = await request(app)
      .post("/api/auth/login")
      .send(credentials);
    const response = await request(app).post("/api/auth/login/verify").send({ challengeId: challenge.body.data.challengeId, otp: lastOtp() });
    expect(response.status).toBe(200);
    const payload = verifyToken(response.body.data.token);

    expect(payload).toEqual({
      userId: response.body.data.user.id,
      role: "customer",
    });
  });

  it("should reject incorrect passwords", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        ...credentials,
        password: "WrongPassword",
      });

    expect(response.status).toBe(401);

    expect(response.body).toEqual({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      },
    });
  });

  it("should reject unregistered emails", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        ...credentials,
        email: "login-test-unknown@example.com",
      });

    expect(response.status).toBe(401);

    expect(response.body).toEqual({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      },
    });
  });

  it("should normalize email before login", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        ...credentials,
        email: "  LOGIN-TEST-USER@EXAMPLE.COM  ",
      });

    expect(response.status).toBe(200);

    expect(response.body.data.email).toBe(credentials.email);
  });

  it.each([
    { email: credentials.email },
    { password: credentials.password },
    { ...credentials, email: "invalid-email" },
    { ...credentials, password: "" },
    { ...credentials, password: "a".repeat(73) },
    { ...credentials, role: "admin" },
    {},
  ])("should reject invalid request: %j", async (body) => {
    const response = await request(app)
      .post("/api/auth/login")
      .send(body);

    expect(response.status).toBe(400);

    expect(response.body.error.code).toBe(
      "VALIDATION_ERROR"
    );
  });

  it("should not expose sensitive user fields", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send(credentials);

    expect(response.status).toBe(200);
    const verified = await request(app).post("/api/auth/login/verify").send({ challengeId: response.body.data.challengeId, otp: lastOtp() });
    expect(verified.status).toBe(200);

    expect(verified.body.data.user).not.toHaveProperty(
      "password"
    );

    expect(verified.body.data.user).not.toHaveProperty(
      "password_hash"
    );
  });

  it("should allow admin login with admin token claims", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send(adminCredentials);

    expect(response.status).toBe(200);
    const verified = await request(app).post("/api/auth/login/verify").send({ challengeId: response.body.data.challengeId, otp: lastOtp() });
    expect(verified.body.data.user.role).toBe("admin");

    const payload = verifyToken(verified.body.data.token);

    expect(payload.role).toBe("admin");
    expect(payload.userId).toBe(verified.body.data.user.id);
  });
});
