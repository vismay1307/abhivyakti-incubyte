import { createHash, randomBytes } from "node:crypto";

import type { UserRepository } from "../repositories/user.repository.js";
import type { PasswordResetTokenRepository } from "../repositories/password-reset-token.repository.js";
import type { EmailService } from "./email.service.js";
import { hashPassword } from "../utils/password.js";
import { AppError } from "../errors/app-error.js";

const RESET_TOKEN_LIFETIME_MS = 15 * 60 * 1000;
const RESET_TOKEN_LIFETIME_MINUTES = 15;

export type PasswordResetUserRepository = Pick<
  UserRepository,
  "findByEmail"
>;

export type PasswordResetEmailSender = Pick<
  EmailService,
  "sendPasswordResetEmail"
>;

export class PasswordResetService {
  constructor(
    private readonly userRepository: PasswordResetUserRepository,
    private readonly tokenRepository: PasswordResetTokenRepository,
    private readonly emailService: PasswordResetEmailSender,
    private readonly clientUrl: string
  ) {}

  async requestReset(email: string): Promise<void> {
    const user = await this.userRepository.findByEmail(email);
    if (!user) return;

    const rawToken = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256")
      .update(rawToken)
      .digest("hex");
    const now = new Date();

    await this.tokenRepository.replaceForUser({
      user_id: user.id,
      token_hash: tokenHash,
      expires_at: new Date(now.getTime() + RESET_TOKEN_LIFETIME_MS),
    });

    const resetUrl = new URL(this.clientUrl);
    resetUrl.pathname = `${resetUrl.pathname.replace(/\/+$/, "")}/reset-password`;
    resetUrl.search = "";
    resetUrl.hash = "";
    resetUrl.searchParams.set("token", rawToken);

    try {
      await this.emailService.sendPasswordResetEmail({
        to: user.email,
        resetUrl: resetUrl.toString(),
        expiresInMinutes: RESET_TOKEN_LIFETIME_MINUTES,
      });
    } catch {
      // Keep the public response indistinguishable when SMTP delivery fails.
    }
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");
    const passwordHash = await hashPassword(password);
    const reset = await this.tokenRepository.resetPasswordWithToken(
      tokenHash,
      passwordHash
    );

    if (!reset) {
      throw new AppError(
        400,
        "INVALID_RESET_TOKEN",
        "Reset token is invalid or expired"
      );
    }
  }
}
