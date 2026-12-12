import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  vi,
} from "vitest";

import request from "supertest";
import bcrypt from "bcrypt";
import { eq, like } from "drizzle-orm";

import type { Express } from "express";

import { createApp } from "../../../src/app.js";

import { env } from "../../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../../src/db/index.js";

import { users } from "../../../src/db/schema/users.js";

const { sendOtpEmailMock } = vi.hoisted(() => ({ sendOtpEmailMock: vi.fn() }));
vi.mock("../../../src/services/email.service.js", () => ({ EmailService: class { sendOtpEmail = sendOtpEmailMock; } }));

describe("POST /api/auth/register", () => {
  let app: Express;
  let database: ReturnType<typeof createDatabase>;

  const endpoint = "/api/auth/register";

  const validInput = {
    name: "Test User",
    email: "register-test-user@example.com",
    password: "Password123",
  };

  // Initialize test database and application
  beforeAll(() => {
    if (env.NODE_ENV !== "test") {
      throw new Error("Tests must run in test environment");
    }

    if (!env.TEST_DATABASE_URL) {
      throw new Error("TEST_DATABASE_URL is required");
    }

    if (env.TEST_DATABASE_URL === env.DATABASE_URL) {
      throw new Error(
        "Test database must be different from development database"
      );
    }

    database = createDatabase(env.TEST_DATABASE_URL);

    // Database is the THIRD argument
    app = createApp(
      env.CLIENT_URL,
      undefined,
      database.db
    );
  });

  // Clean up only registration test users
  beforeEach(async () => {
    sendOtpEmailMock.mockReset().mockResolvedValue(undefined);
    await database.db
      .delete(users)
      .where(
        like(users.email, "register-test-%@example.com")
      );
    app = createApp(env.CLIENT_URL, undefined, database.db);
  });

  // Clean test data and close database connection
  afterAll(async () => {
    if (database) {
      try {
        await database.db
          .delete(users)
          .where(
            like(users.email, "register-test-%@example.com")
          );
      } finally {
        await closeDatabase(database.pool);
      }
    }
  });

  // 1. Successful registration
  it("should register a new user successfully", async () => {
    const response = await request(app)
      .post(endpoint)
      .send(validInput);

    expect(response.status).toBe(201);

    expect(response.body).toEqual({
      success: true,
      message: "Verification code sent",
      data: { challengeId: expect.any(String), email: validInput.email },
    });
  });

  // 2. Database persistence
  it("should persist the registered user in PostgreSQL", async () => {
    const response = await request(app)
      .post(endpoint)
      .send(validInput);

    expect(response.status).toBe(201);

    const [storedUser] = await database.db
      .select()
      .from(users)
      .where(eq(users.email, validInput.email));

    expect(storedUser).toBeDefined();
    expect(storedUser?.full_name).toBe(validInput.name);
    expect(storedUser?.role).toBe("customer");
    expect(storedUser?.email_verified_at).toBeNull();
  });

  // 3. Password hashing
  it("should store a hashed password instead of plain text", async () => {
    const response = await request(app)
      .post(endpoint)
      .send(validInput);

    expect(response.status).toBe(201);

    const [storedUser] = await database.db
      .select()
      .from(users)
      .where(eq(users.email, validInput.email));

    expect(storedUser).toBeDefined();

    if (!storedUser) {
      throw new Error("Registered user not found");
    }

    expect(storedUser.password_hash).not.toBe(
      validInput.password
    );

    expect(
      await bcrypt.compare(
        validInput.password,
        storedUser.password_hash
      )
    ).toBe(true);
  });

  // 4. Sensitive data protection
  it("should not expose password information", async () => {
    const response = await request(app)
      .post(endpoint)
      .send(validInput);

    expect(response.status).toBe(201);

    expect(response.body.data).not.toHaveProperty(
      "password"
    );

    expect(response.body.data).not.toHaveProperty(
      "password_hash"
    );

    expect(response.body.data).not.toHaveProperty(
      "passwordHash"
    );
  });

  // 5. Email normalization
  it("should normalize email before storing the user", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({
        ...validInput,
        email: "  REGISTER-TEST-USER@EXAMPLE.COM  ",
      });

    expect(response.status).toBe(201);

    expect(response.body.data.email).toBe(validInput.email);

    const [storedUser] = await database.db
      .select()
      .from(users)
      .where(eq(users.email, validInput.email));

    expect(storedUser?.email).toBe(validInput.email);
  });

  // 6. Duplicate email
  it("should reject registration with an existing email", async () => {
    const firstResponse = await request(app)
      .post(endpoint)
      .send(validInput);

    expect(firstResponse.status).toBe(201);

    const response = await request(app)
      .post(endpoint)
      .send(validInput);

    expect(response.status).toBe(409);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: "CONFLICT",
        message: "Email already registered",
      },
    });
  });

  // 7. Case-insensitive duplicate email
  it("should reject duplicate emails with different casing", async () => {
    const firstResponse = await request(app)
      .post(endpoint)
      .send(validInput);

    expect(firstResponse.status).toBe(201);

    const response = await request(app)
      .post(endpoint)
      .send({
        ...validInput,
        email: validInput.email.toUpperCase(),
      });

    expect(response.status).toBe(409);
  });

  // 8. Missing name
  it("should reject registration without a name", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({
        email: validInput.email,
        password: validInput.password,
      });

    expect(response.status).toBe(400);
  });

  // 9. Missing email
  it("should reject registration without an email", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({
        name: validInput.name,
        password: validInput.password,
      });

    expect(response.status).toBe(400);
  });

  // 10. Missing password
  it("should reject registration without a password", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({
        name: validInput.name,
        email: validInput.email,
      });

    expect(response.status).toBe(400);
  });

  // 11. Invalid email
  it("should reject invalid email addresses", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({
        ...validInput,
        email: "invalid-email",
      });

    expect(response.status).toBe(400);
  });

  // 12. Invalid name
  it("should reject names shorter than two characters", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({
        ...validInput,
        name: "A",
      });

    expect(response.status).toBe(400);
  });

  // 13. Short password
  it("should reject passwords shorter than eight characters", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({
        ...validInput,
        password: "1234567",
      });

    expect(response.status).toBe(400);
  });

  // 14. Password byte limit
  it("should reject passwords exceeding 72 UTF-8 bytes", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({
        ...validInput,
        password: "é".repeat(37),
      });

    expect(response.status).toBe(400);
  });

  // 15. Privilege escalation prevention
  it("should reject attempts to register as an admin", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({
        ...validInput,
        role: "admin",
      });

    expect(response.status).toBe(400);
  });

  // 16. Invalid request should not modify database
  it("should not create a user when validation fails", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({
        ...validInput,
        password: "123",
      });

    expect(response.status).toBe(400);

    const storedUsers = await database.db
      .select()
      .from(users)
      .where(eq(users.email, validInput.email));

    expect(storedUsers).toHaveLength(0);
  });

  // 17. Empty request
  it("should reject an empty request body", async () => {
    const response = await request(app)
      .post(endpoint)
      .send({});

    expect(response.status).toBe(400);
  });

  // 18. Concurrent duplicate registration
  it("should prevent concurrent duplicate registrations", async () => {
    const responses = await Promise.all([
      request(app).post(endpoint).send(validInput),
      request(app).post(endpoint).send(validInput),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const storedUsers = await database.db
      .select()
      .from(users)
      .where(eq(users.email, validInput.email));

    expect(storedUsers).toHaveLength(1);
  });
});
