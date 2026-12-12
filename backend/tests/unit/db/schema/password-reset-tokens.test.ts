import { describe, expect, it } from "vitest";
import { getTableConfig } from "drizzle-orm/pg-core";
import { users } from "../../../../src/db/schema/users.js";
import { passwordResetTokens } from "../../../../src/db/schema/password-reset-tokens.js";

describe("Password reset token schema", () => {
  it("uses the password_reset_tokens table", () => {
    expect(getTableConfig(passwordResetTokens).name).toBe("password_reset_tokens");
  });

  it("stores a generated UUID primary key and a unique token hash", () => {
    expect(passwordResetTokens.id.getSQLType()).toBe("uuid");
    expect(passwordResetTokens.id.primary).toBe(true);
    expect(passwordResetTokens.id.hasDefault).toBe(true);
    expect(passwordResetTokens.token_hash.notNull).toBe(true);
    expect(passwordResetTokens.token_hash.isUnique).toBe(true);
  });

  it("associates each token with a user through a foreign key", () => {
    const foreignKeys = getTableConfig(passwordResetTokens).foreignKeys;
    expect(foreignKeys).toHaveLength(1);
    expect(foreignKeys[0]?.reference().foreignTable).toBe(users);
    expect(passwordResetTokens.user_id.notNull).toBe(true);
  });

  it("stores expiration, optional consumption time, and creation time", () => {
    expect(passwordResetTokens.expires_at.getSQLType()).toBe("timestamp with time zone");
    expect(passwordResetTokens.expires_at.notNull).toBe(true);
    expect(passwordResetTokens.used_at.getSQLType()).toBe("timestamp with time zone");
    expect(passwordResetTokens.used_at.notNull).toBe(false);
    expect(passwordResetTokens.created_at.notNull).toBe(true);
    expect(passwordResetTokens.created_at.hasDefault).toBe(true);
  });

  it("indexes user lookups and token expiration", () => {
    const indexNames = getTableConfig(passwordResetTokens).indexes.map(
      (index) => index.config.name
    );
    expect(indexNames).toContain("password_reset_tokens_user_id_idx");
    expect(indexNames).toContain("password_reset_tokens_expires_at_idx");
  });
});
