import { beforeAll, describe, expect, it } from "vitest";
import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";

import { users } from "../../../../src/db/schema/users.js";

type OtpPurposeEnum = {
  enumValues: readonly string[];
};

const otpSchemaPath = "../../../../src/db/schema/otp-challenges.js";
let otpChallenges: PgTable | undefined;
let otpPurposeEnum: OtpPurposeEnum | undefined;

const getConfig = () => {
  expect(otpChallenges).toBeDefined();
  return otpChallenges ? getTableConfig(otpChallenges) : undefined;
};

describe("OTP challenge database schema", () => {
  beforeAll(async () => {
    try {
      const schema = (await import(otpSchemaPath)) as {
        otpChallenges: PgTable;
        otpPurposeEnum: OtpPurposeEnum;
      };
      otpChallenges = schema.otpChallenges;
      otpPurposeEnum = schema.otpPurposeEnum;
    } catch {
      // Missing schema remains visible through the expected schema assertions.
    }
  });

  it("defines a uniquely identified OTP challenge table", () => {
    const config = getConfig();
    const columns = config?.columns.map((column) => column.name);

    expect(config?.name).toBe("otp_challenges");
    expect(columns).toEqual([
      "id",
      "user_id",
      "otp_hash",
      "purpose",
      "expires_at",
      "failed_attempts",
      "consumed_at",
      "created_at",
    ]);
    expect(config?.columns.find((column) => column.name === "id")?.primary).toBe(true);
    expect(config?.columns.find((column) => column.name === "id")?.getSQLType()).toBe("uuid");
  });

  it("stores only an OTP hash and associates it with its user", () => {
    const config = getConfig();
    const foreignKeys = config?.foreignKeys ?? [];

    expect(config?.columns.find((column) => column.name === "otp_hash")?.getSQLType()).toBe("varchar(64)");
    expect(config?.columns.find((column) => column.name === "otp_hash")?.notNull).toBe(true);
    expect(config?.columns.some((column) => column.name === "otp")).toBe(false);
    expect(foreignKeys).toHaveLength(1);
    expect(foreignKeys[0]?.reference().foreignTable).toBe(users);
    expect(foreignKeys[0]?.onDelete).toBe("cascade");
  });

  it("supports only registration, login, and password recovery purposes", () => {
    expect(otpPurposeEnum?.enumValues).toEqual([
      "registration",
      "login",
      "password_reset",
    ]);
    expect(getConfig()?.columns.find((column) => column.name === "purpose")?.getSQLType()).toBe("otp_purpose");
  });

  it("tracks expiry, failed attempts, consumption, and creation", () => {
    const columns = new Map(getConfig()?.columns.map((column) => [column.name, column]));
    expect(columns.get("expires_at")?.getSQLType()).toBe("timestamp with time zone");
    expect(columns.get("expires_at")?.notNull).toBe(true);
    expect(columns.get("failed_attempts")?.getSQLType()).toBe("integer");
    expect(columns.get("failed_attempts")?.notNull).toBe(true);
    expect(columns.get("failed_attempts")?.hasDefault).toBe(true);
    expect(columns.get("failed_attempts")?.default).toBe(0);
    expect(columns.get("consumed_at")?.getSQLType()).toBe("timestamp with time zone");
    expect(columns.get("consumed_at")?.notNull).toBe(false);
    expect(columns.get("created_at")?.notNull).toBe(true);
    expect(columns.get("created_at")?.hasDefault).toBe(true);
  });

  it("indexes challenge owner and expiry for verification and cleanup", () => {
    const names = getConfig()?.indexes.map((index) => index.config.name);
    expect(names).toContain("otp_challenges_user_id_idx");
    expect(names).toContain("otp_challenges_expires_at_idx");
  });
});
