import { and, eq, isNull, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import { passwordResetTokens } from "../db/schema/password-reset-tokens.js";
import { users } from "../db/schema/users.js";
import { otpChallenges } from "../db/schema/otp-challenges.js";

export type NewPasswordResetToken = {
  user_id: string;
  token_hash: string;
  expires_at: Date;
};

export class PasswordResetTokenRepository {
  constructor(
    private readonly db: NodePgDatabase
  ) {}

  async replaceForUser(
    input: NewPasswordResetToken
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(passwordResetTokens)
        .set({ used_at: new Date() })
        .where(and(
          eq(passwordResetTokens.user_id, input.user_id),
          isNull(passwordResetTokens.used_at)
        ));

      await tx.update(otpChallenges).set({ consumed_at: new Date() }).where(and(
        eq(otpChallenges.user_id, input.user_id),
        isNull(otpChallenges.consumed_at)
      ));

      await tx
        .insert(passwordResetTokens)
        .values(input);
    });
  }

  async resetPasswordWithToken(
    tokenHash: string,
    passwordHash: string
  ): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [token] = await tx
        .select()
        .from(passwordResetTokens)
        .where(eq(passwordResetTokens.token_hash, tokenHash))
        .for("update");

      const now = new Date();
      if (!token || token.used_at || token.expires_at <= now) {
        return false;
      }

      const [updatedUser] = await tx
        .update(users)
        .set({
          password_hash: passwordHash,
          token_version: sql<number>`${users.token_version} + 1`,
          updated_at: now,
        })
        .where(eq(users.id, token.user_id))
        .returning({ id: users.id });

      if (!updatedUser) return false;

      await tx
        .update(passwordResetTokens)
        .set({ used_at: now })
        .where(and(
          eq(passwordResetTokens.user_id, token.user_id),
          isNull(passwordResetTokens.used_at)
        ));

      await tx.update(otpChallenges).set({ consumed_at: now }).where(and(
        eq(otpChallenges.user_id, token.user_id),
        isNull(otpChallenges.consumed_at)
      ));

      return true;
    });
  }
}
