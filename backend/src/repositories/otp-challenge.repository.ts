import { and, desc, eq, gt, isNull } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { otpChallenges } from "../db/schema/otp-challenges.js";
import { users } from "../db/schema/users.js";
import { AppError } from "../errors/app-error.js";
import { verifyOtpHash, type OtpPurpose } from "../utils/otp.js";

const invalidOtp = () => new AppError(400, "INVALID_OTP", "The code is invalid or expired.");

export class OtpChallengeRepository {
  constructor(private readonly db: NodePgDatabase) {}

  async issue(input: { id: string; userId: string; purpose: OtpPurpose; otpHash: string; now?: Date }): Promise<void> {
    const now = input.now ?? new Date();
    await this.db.transaction(async (tx) => {
      await tx.select({ id: users.id }).from(users).where(eq(users.id, input.userId)).for("update");
      const recent = await tx.select().from(otpChallenges)
        .where(and(eq(otpChallenges.user_id, input.userId), gt(otpChallenges.created_at, new Date(now.getTime() - 15 * 60_000))))
        .orderBy(desc(otpChallenges.created_at)).for("update");
      if (recent.length >= 5) throw new AppError(429, "RATE_LIMITED", "Too many verification code requests. Try again later.");
      const samePurpose = recent.find((challenge) => challenge.purpose === input.purpose);
      if (samePurpose && !samePurpose.consumed_at && samePurpose.created_at.getTime() > now.getTime() - 60_000) {
        throw new AppError(429, "RATE_LIMITED", "Please wait before requesting another code.");
      }
      await tx.update(otpChallenges).set({ consumed_at: now })
        .where(and(eq(otpChallenges.user_id, input.userId), eq(otpChallenges.purpose, input.purpose), isNull(otpChallenges.consumed_at)));
      await tx.insert(otpChallenges).values({
        id: input.id, user_id: input.userId, otp_hash: input.otpHash, purpose: input.purpose,
        expires_at: new Date(now.getTime() + 5 * 60_000), created_at: now,
      });
    });
  }

  async verify(challengeId: string, purpose: OtpPurpose, otp: string, secret: string): Promise<string> {
    const userId = await this.db.transaction(async (tx) => {
      const [initial] = await tx.select({ user_id: otpChallenges.user_id }).from(otpChallenges)
        .where(and(eq(otpChallenges.id, challengeId), eq(otpChallenges.purpose, purpose))).limit(1);
      if (!initial) return null;
      await tx.select({ id: users.id }).from(users).where(eq(users.id, initial.user_id)).for("update");
      const [challenge] = await tx.select().from(otpChallenges)
        .where(and(eq(otpChallenges.id, challengeId), eq(otpChallenges.purpose, purpose)))
        .for("update");
      const now = new Date();
      if (!challenge || challenge.consumed_at || challenge.expires_at <= now || challenge.failed_attempts >= 5) return null;
      if (!verifyOtpHash(secret, challenge.otp_hash, { challengeId, purpose, otp })) {
        const failedAttempts = challenge.failed_attempts + 1;
        await tx.update(otpChallenges).set({
          failed_attempts: failedAttempts,
          ...(failedAttempts >= 5 ? { consumed_at: now } : {}),
        }).where(eq(otpChallenges.id, challengeId));
        return null;
      }
      await tx.update(otpChallenges).set({ consumed_at: now }).where(eq(otpChallenges.id, challengeId));
      return challenge.user_id;
    });
    if (!userId) throw invalidOtp();
    return userId;
  }

  async verifyRegistration(challengeId: string, otp: string, secret: string): Promise<void> {
    const verified = await this.db.transaction(async (tx) => {
      const [initial] = await tx.select({ user_id: otpChallenges.user_id }).from(otpChallenges)
        .where(and(eq(otpChallenges.id, challengeId), eq(otpChallenges.purpose, "registration"))).limit(1);
      if (!initial) return false;
      await tx.select({ id: users.id }).from(users).where(eq(users.id, initial.user_id)).for("update");
      const [challenge] = await tx.select().from(otpChallenges)
        .where(and(eq(otpChallenges.id, challengeId), eq(otpChallenges.purpose, "registration")))
        .for("update");
      const now = new Date();
      if (!challenge || challenge.consumed_at || challenge.expires_at <= now || challenge.failed_attempts >= 5) return false;
      if (!verifyOtpHash(secret, challenge.otp_hash, { challengeId, purpose: "registration", otp })) {
        const attempts = challenge.failed_attempts + 1;
        await tx.update(otpChallenges).set({ failed_attempts: attempts, ...(attempts >= 5 ? { consumed_at: now } : {}) }).where(eq(otpChallenges.id, challengeId));
        return false;
      }
      await tx.update(otpChallenges).set({ consumed_at: now }).where(eq(otpChallenges.id, challengeId));
      await tx.update(users).set({ email_verified_at: now, updated_at: now }).where(eq(users.id, challenge.user_id));
      return true;
    });
    if (!verified) throw invalidOtp();
  }

  async verifyLogin(challengeId: string, otp: string, secret: string) {
    const user = await this.db.transaction(async (tx) => {
      const [initial] = await tx.select({ user_id: otpChallenges.user_id }).from(otpChallenges)
        .where(and(eq(otpChallenges.id, challengeId), eq(otpChallenges.purpose, "login"))).limit(1);
      if (!initial) return null;
      await tx.select({ id: users.id }).from(users).where(eq(users.id, initial.user_id)).for("update");
      const [challenge] = await tx.select().from(otpChallenges)
        .where(and(eq(otpChallenges.id, challengeId), eq(otpChallenges.purpose, "login"))).for("update");
      const now = new Date();
      if (!challenge || challenge.consumed_at || challenge.expires_at <= now || challenge.failed_attempts >= 5) return null;
      if (!verifyOtpHash(secret, challenge.otp_hash, { challengeId, purpose: "login", otp })) {
        const attempts = challenge.failed_attempts + 1;
        await tx.update(otpChallenges).set({ failed_attempts: attempts, ...(attempts >= 5 ? { consumed_at: now } : {}) }).where(eq(otpChallenges.id, challengeId));
        return null;
      }
      await tx.update(otpChallenges).set({ consumed_at: now }).where(eq(otpChallenges.id, challengeId));
      const [account] = await tx.select({ id: users.id, full_name: users.full_name, email: users.email, role: users.role, token_version: users.token_version, email_verified_at: users.email_verified_at }).from(users).where(eq(users.id, challenge.user_id));
      return account?.email_verified_at ? account : null;
    });
    if (!user) throw invalidOtp();
    return user;
  }

  async findActive(challengeId: string) {
    const [row] = await this.db.select().from(otpChallenges).where(and(eq(otpChallenges.id, challengeId), isNull(otpChallenges.consumed_at))).limit(1);
    return row ?? null;
  }

  async invalidate(challengeId: string): Promise<string | null> {
    const [row] = await this.db.update(otpChallenges).set({ consumed_at: new Date() })
      .where(and(eq(otpChallenges.id, challengeId), isNull(otpChallenges.consumed_at))).returning({ userId: otpChallenges.user_id, purpose: otpChallenges.purpose });
    return row ? `${row.userId}:${row.purpose}` : null;
  }
}
