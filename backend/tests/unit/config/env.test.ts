import { describe, it, expect } from "vitest";
import { validateEnv } from "../../../src/config/env.js"

describe("Environment Variable Validation", () => {
  // Valid environment variables used as a baseline
  const validEnv = {
  NODE_ENV: "test",
  PORT: "5000",
  DATABASE_URL: "postgresql://user:password@localhost:5432/event_db",
  TEST_DATABASE_URL: "postgresql://user:password@localhost:5432/event_test_db",
  JWT_SECRET: "test-secret-key-env-var",
  JWT_EXPIRES_IN: "7d",
  CLIENT_URL: "http://localhost:5173",
  SMTP_HOST: "smtp.example.com",
  SMTP_PORT: "587",
  SMTP_SECURE: "false",
  SMTP_USER: "mailer@example.com",
  SMTP_PASS: "smtp-test-password",
  SMTP_FROM: "Abhivyakti <no-reply@example.com>",
  OTP_SECRET: "test-otp-hmac-secret-at-least-32-bytes-long",
};

  // 1. Valid Environment Configuration
  describe("Valid Configuration", () => {
    it("should accept valid environment variables", () => {
      const result = validateEnv(validEnv);

      expect(result).toEqual({
        ...validEnv,
        PORT: 5000,
        SMTP_PORT: 587,
        SMTP_SECURE: false,
      });
    });
  });

  describe("OTP_SECRET", () => {
    it("accepts a dedicated OTP HMAC secret", () => {
      expect(validateEnv(validEnv).OTP_SECRET).toBe(validEnv.OTP_SECRET);
    });

    it("requires OTP_SECRET", () => {
      expect(() => validateEnv({ ...validEnv, OTP_SECRET: undefined }))
        .toThrow(/OTP_SECRET/);
    });

    it("rejects secrets shorter than 32 characters", () => {
      expect(() => validateEnv({ ...validEnv, OTP_SECRET: "too-short" }))
        .toThrow(/OTP_SECRET/);
    });
  });

  // 2. NODE_ENV Validation
  describe("NODE_ENV", () => {
    it.each(["development", "production", "test"])(
      "should accept NODE_ENV as %s",
      (nodeEnv) => {
        const result = validateEnv({
          ...validEnv,
          NODE_ENV: nodeEnv,
        });

        expect(result.NODE_ENV).toBe(nodeEnv);
      }
    );

    it("should reject an invalid NODE_ENV", () => {
      expect(() =>
        validateEnv({
          ...validEnv,
          NODE_ENV: "invalid",
        })
      ).toThrow(/NODE_ENV/);
    });

    it("should reject a missing NODE_ENV", () => {
      expect(() =>
        validateEnv({
          ...validEnv,
          NODE_ENV: undefined,
        })
      ).toThrow(/NODE_ENV/);
    });
  });

  // 3. PORT Validation
  describe("PORT", () => {
    it("should convert PORT from string to number", () => {
      const result = validateEnv(validEnv);

      expect(result.PORT).toBe(5000);
      expect(typeof result.PORT).toBe("number");
    });

    it.each(["1", "65535"])(
      "should accept valid boundary PORT: %s",
      (port) => {
        const result = validateEnv({
          ...validEnv,
          PORT: port,
        });

        expect(result.PORT).toBe(Number(port));
      }
    );

    it.each(["abc", "0", "-1", "65536", "5000.5", "", " "])(
      "should reject invalid PORT: %s",
      (port) => {
        expect(() =>
          validateEnv({
            ...validEnv,
            PORT: port,
          })
        ).toThrow(/PORT/);
      }
    );

    it("should reject a missing PORT", () => {
      expect(() =>
        validateEnv({
          ...validEnv,
          PORT: undefined,
        })
      ).toThrow(/PORT/);
    });
  });

  // 4. DATABASE_URL Validation
  describe("DATABASE_URL", () => {
    it("should accept a valid PostgreSQL URL", () => {
      const result = validateEnv(validEnv);

      expect(result.DATABASE_URL).toBe(validEnv.DATABASE_URL);
    });

    it.each([
      "",
      "invalid-url",
      "https://example.com",
      "mongodb://localhost:27017/event_db",
    ])("should reject invalid DATABASE_URL: %s", (url) => {
      expect(() =>
        validateEnv({
          ...validEnv,
          DATABASE_URL: url,
        })
      ).toThrow(/DATABASE_URL/);
    });

    it("should reject a missing DATABASE_URL", () => {
      expect(() =>
        validateEnv({
          ...validEnv,
          DATABASE_URL: undefined,
        })
      ).toThrow(/DATABASE_URL/);
    });
  });

  // 5. TEST_DATABASE_URL Validation
  describe("TEST_DATABASE_URL", () => {
    it("should accept a valid test database URL", () => {
      const result = validateEnv(validEnv);

      expect(result.TEST_DATABASE_URL).toBe(
        validEnv.TEST_DATABASE_URL
      );
    });

    it("should require TEST_DATABASE_URL in test environment", () => {
      expect(() =>
        validateEnv({
          ...validEnv,
          NODE_ENV: "test",
          TEST_DATABASE_URL: undefined,
        })
      ).toThrow(/TEST_DATABASE_URL/);
    });

    it.each(["development", "production"])(
      "should not require TEST_DATABASE_URL in %s environment",
      (nodeEnv) => {
        expect(() =>
          validateEnv({
            ...validEnv,
            NODE_ENV: nodeEnv,
            TEST_DATABASE_URL: undefined,
          })
        ).not.toThrow();
      }
    );

    it.each([
      "",
      "invalid-url",
      "https://example.com",
      "mongodb://localhost:27017/test_db",
    ])("should reject invalid TEST_DATABASE_URL: %s", (url) => {
      expect(() =>
        validateEnv({
          ...validEnv,
          TEST_DATABASE_URL: url,
        })
      ).toThrow(/TEST_DATABASE_URL/);
    });
  });

  // 6. JWT_SECRET Validation
  describe("JWT_SECRET", () => {
    it("should accept a valid JWT_SECRET", () => {
      const result = validateEnv(validEnv);

      expect(result.JWT_SECRET).toBe(validEnv.JWT_SECRET);
    });

    it("should reject a missing JWT_SECRET", () => {
      expect(() =>
        validateEnv({
          ...validEnv,
          JWT_SECRET: undefined,
        })
      ).toThrow(/JWT_SECRET/);
    });

    it.each(["", " ", "   "])(
      "should reject an empty or whitespace-only JWT_SECRET",
      (secret) => {
        expect(() =>
          validateEnv({
            ...validEnv,
            JWT_SECRET: secret,
          })
        ).toThrow(/JWT_SECRET/);
      }
    );
  });

  // 7. JWT_EXPIRES_IN Validation
  describe("JWT_EXPIRES_IN", () => {
    it.each(["30s", "30m", "24h", "7d"])(
      "should accept valid JWT expiration: %s",
      (expiresIn) => {
        const result = validateEnv({
          ...validEnv,
          JWT_EXPIRES_IN: expiresIn,
        });

        expect(result.JWT_EXPIRES_IN).toBe(expiresIn);
      }
    );

    it.each(["", "invalid", "-7d", "0h", "7x", "100"])(
      "should reject invalid JWT expiration: %s",
      (expiresIn) => {
        expect(() =>
          validateEnv({
            ...validEnv,
            JWT_EXPIRES_IN: expiresIn,
          })
        ).toThrow(/JWT_EXPIRES_IN/);
      }
    );

    it("should reject a missing JWT_EXPIRES_IN", () => {
      expect(() =>
        validateEnv({
          ...validEnv,
          JWT_EXPIRES_IN: undefined,
        })
      ).toThrow(/JWT_EXPIRES_IN/);
    });
  });

  // 8. CLIENT_URL Validation
  describe("CLIENT_URL", () => {
    it.each([
      "http://localhost:5173",
      "https://example.com",
    ])("should accept valid CLIENT_URL: %s", (url) => {
      const result = validateEnv({
        ...validEnv,
        CLIENT_URL: url,
      });

      expect(result.CLIENT_URL).toBe(url);
    });

    it.each(["", "invalid-url", "ftp://example.com"])(
      "should reject invalid CLIENT_URL: %s",
      (url) => {
        expect(() =>
          validateEnv({
            ...validEnv,
            CLIENT_URL: url,
          })
        ).toThrow(/CLIENT_URL/);
      }
    );

    it("should reject a missing CLIENT_URL", () => {
      expect(() =>
        validateEnv({
          ...validEnv,
          CLIENT_URL: undefined,
        })
      ).toThrow(/CLIENT_URL/);
    });
  });
});
