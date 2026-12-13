import { randomUUID, randomBytes, createHash } from "node:crypto";
import type { UserRepository } from "../repositories/user.repository.js";
import type { OtpChallengeRepository } from "../repositories/otp-challenge.repository.js";
import type { PasswordResetTokenRepository } from "../repositories/password-reset-token.repository.js";
import type { EmailService } from "./email.service.js";
import { env } from "../config/index.js";
import { AppError } from "../errors/app-error.js";
import { comparePassword, hashPassword } from "../utils/password.js";
import { generateToken } from "../utils/jwt.js";
import { generateOtp, hashOtp, type OtpPurpose } from "../utils/otp.js";
import { hasPostgresErrorCode } from "../utils/postgres-error.js";
import type { RegisterInput, LoginInput } from "../validators/auth.validators.js";

const publicUser = (user: { id: string; full_name: string; email: string; role: "admin" | "customer" }) => ({
  id: user.id, name: user.full_name, email: user.email, role: user.role,
});

export class OtpAuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly challenges: OtpChallengeRepository,
    private readonly resetTokens: PasswordResetTokenRepository,
    private readonly emailService: Pick<EmailService, "sendOtpEmail">,
  ) {}

  private async issue(user: { id: string; email: string }, purpose: OtpPurpose) {
    const id = randomUUID();
    const otp = generateOtp();
    await this.challenges.issue({ id, userId: user.id, purpose, otpHash: hashOtp(env.OTP_SECRET, { challengeId: id, purpose, otp }) });
    try {
      await this.emailService.sendOtpEmail({ to: user.email, otp, purpose, expiresInMinutes: 5 });
    } catch {
      // Keep OTP and account existence out of SMTP error responses.
    }
    return id;
  }

  async register(input: RegisterInput) {
    let user = await this.userRepository.findByEmail(input.email);
    if (user) throw new AppError(409, "CONFLICT", "Email already registered");
    if (!user) {
      try {
        user = await this.userRepository.createUser({ full_name: input.name, email: input.email, password_hash: await hashPassword(input.password) });
      } catch (error) {
        if (!hasPostgresErrorCode(error, "23505")) throw error;
        user = await this.userRepository.findByEmail(input.email);
        if (!user) throw error;
        throw new AppError(409, "CONFLICT", "Email already registered");
      }
    }
    const challengeId = await this.issue(user, "registration");
    return { challengeId, email: user.email };
  }

  async verifyRegistration(challengeId: string, otp: string) {
    await this.challenges.verifyRegistration(challengeId, otp, env.OTP_SECRET);
    return { verified: true };
  }

  async login(input: LoginInput) {
    const user = await this.userRepository.findByEmail(input.email);
    if (!user || !(await comparePassword(input.password, user.password_hash))) {
      throw new AppError(401, "UNAUTHORIZED", "Invalid email or password");
    }
    const purpose: OtpPurpose = user.email_verified_at ? "login" : "registration";
    const challengeId = await this.issue(user, purpose);
    return { challengeId, email: user.email, purpose };
  }

  async verifyLogin(challengeId: string, otp: string) {
    const user = await this.challenges.verifyLogin(challengeId, otp, env.OTP_SECRET);
    return {
      token: generateToken({ userId: user.id, role: user.role, sessionVersion: user.token_version }),
      user: publicUser(user),
    };
  }
  async getCurrentUser(userId: string) {
  const user = await this.userRepository.findById(userId);

  if (!user) {
    throw new AppError(
      401,
      "UNAUTHORIZED",
      "User account no longer exists"
    );
  }

  return publicUser(user);
}

  async resend(challengeId: string) {
    const challenge = await this.challenges.findActive(challengeId);
    if (!challenge || challenge.expires_at <= new Date()) return { challengeId: randomUUID() };
    const user = await this.userRepository.findById(challenge.user_id);
    if (!user) return { challengeId: randomUUID() };
    return { challengeId: await this.issue(user, challenge.purpose) };
  }

  async requestPasswordReset(email: string) {
    const user = await this.userRepository.findByEmail(email);
    if (!user) return { challengeId: randomUUID() };
    return { challengeId: await this.issue(user, "password_reset") };
  }

  async verifyPasswordReset(challengeId: string, otp: string) {
    const userId = await this.challenges.verify(challengeId, "password_reset", otp, env.OTP_SECRET);
    const rawToken = randomBytes(32).toString("base64url");
    await this.resetTokens.replaceForUser({
      user_id: userId,
      token_hash: createHash("sha256").update(rawToken).digest("hex"),
      expires_at: new Date(Date.now() + 10 * 60_000),
    });
    return { resetToken: rawToken };
  }

  async resetPassword(token: string, password: string) {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const accepted = await this.resetTokens.resetPasswordWithToken(tokenHash, await hashPassword(password));
    if (!accepted) throw new AppError(400, "INVALID_RESET_TOKEN", "Reset authorization is invalid or expired");
    return { reset: true };
  }
}
