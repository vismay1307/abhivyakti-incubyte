import { describe, it, expect } from "vitest";
import { getDatabaseUrl } from "../../../src/db/index.js";
import type { Env } from "../../../src/config/env.js";

describe("Database URL Selection", () => {
  const validEnv: Env = {
    NODE_ENV: "development",
    PORT: 5000,
    DATABASE_URL:
      "postgresql://user:password@localhost:5432/event_db",
    TEST_DATABASE_URL:
      "postgresql://user:password@localhost:5432/event_test_db",
    JWT_SECRET: "test-secret-key",
    OTP_SECRET: "test-otp-hmac-secret-at-least-32-bytes-long",
    JWT_EXPIRES_IN: "7d",
    CLIENT_URL: "http://localhost:5173",
    SMTP_HOST: "",
    SMTP_PORT: 587,
    SMTP_SECURE: false,
    SMTP_USER: "",
    SMTP_PASS: "",
    SMTP_FROM: "",
  };

  it("should select DATABASE_URL in development environment", () => {
    const result = getDatabaseUrl({
      ...validEnv,
      NODE_ENV: "development",
    });

    expect(result).toBe(validEnv.DATABASE_URL);
  });

  it("should select DATABASE_URL in production environment", () => {
    const result = getDatabaseUrl({
      ...validEnv,
      NODE_ENV: "production",
    });

    expect(result).toBe(validEnv.DATABASE_URL);
  });

  it("should select TEST_DATABASE_URL in test environment", () => {
    const result = getDatabaseUrl({
      ...validEnv,
      NODE_ENV: "test",
    });

    expect(result).toBe(validEnv.TEST_DATABASE_URL);
  });

  it("should reject a missing TEST_DATABASE_URL in test environment", () => {
    expect(() =>
      getDatabaseUrl({
        ...validEnv,
        NODE_ENV: "test",
        TEST_DATABASE_URL: undefined,
      })
    ).toThrow(/TEST_DATABASE_URL/);
  });

  it("should not require TEST_DATABASE_URL in development environment", () => {
    const result = getDatabaseUrl({
      ...validEnv,
      NODE_ENV: "development",
      TEST_DATABASE_URL: undefined,
    });

    expect(result).toBe(validEnv.DATABASE_URL);
  });
});
