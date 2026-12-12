import { and, eq, isNull } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import { passwordResetTokens } from "../db/schema/password-reset-tokens.js";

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

      await tx
        .insert(passwordResetTokens)
        .values(input);
    });
  }
}
