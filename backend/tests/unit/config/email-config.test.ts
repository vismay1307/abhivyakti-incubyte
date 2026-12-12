import { describe, expect, it } from "vitest";
import { validateEnv } from "../../../src/config/env.js";

describe("SMTP environment configuration", () => {
  const baseEnv = {
    NODE_ENV: "test",
    PORT: "5000",
    DATABASE_URL: "postgresql://user:password@localhost:5432/event_db",
    TEST_DATABASE_URL: "postgresql://user:password@localhost:5432/event_test_db",
    JWT_SECRET: "test-secret-key-env-var",
    OTP_SECRET: "test-otp-hmac-secret-at-least-32-bytes-long",
    JWT_EXPIRES_IN: "7d",
    CLIENT_URL: "http://localhost:5173",
  };

  it("parses SMTP port and security settings from environment strings", () => {
    const result = validateEnv({
      ...baseEnv,
      SMTP_HOST: "smtp.example.com",
      SMTP_PORT: "587",
      SMTP_SECURE: "false",
      SMTP_USER: "mailer@example.com",
      SMTP_PASS: "smtp-test-password",
      SMTP_FROM: "Abhivyakti <no-reply@example.com>",
    });

    expect(result.SMTP_HOST).toBe("smtp.example.com");
    expect(result.SMTP_PORT).toBe(587);
    expect(result.SMTP_SECURE).toBe(false);
    expect(result.SMTP_USER).toBe("mailer@example.com");
    expect(result.SMTP_PASS).toBe("smtp-test-password");
    expect(result.SMTP_FROM).toBe("Abhivyakti <no-reply@example.com>");
  });

  it.each([
    ["true", true],
    ["false", false],
  ])("parses SMTP_SECURE=%s as a boolean", (value, expected) => {
    const result = validateEnv({ ...baseEnv, SMTP_SECURE: value });
    expect(result.SMTP_SECURE).toBe(expected);
  });

  it("uses the documented SMTP defaults when optional settings are absent", () => {
    const result = validateEnv(baseEnv);
    expect(result.SMTP_PORT).toBe(587);
    expect(result.SMTP_SECURE).toBe(false);
  });

  it.each(["0", "-1", "65536", "not-a-port"])(
    "rejects invalid SMTP port %s",
    (port) => {
      expect(() => validateEnv({ ...baseEnv, SMTP_PORT: port })).toThrow(/SMTP_PORT/);
    }
  );
});
