import { createTransport } from "nodemailer";

import { env } from "../config/index.js";

export type PasswordResetEmail = {
  to: string;
  resetUrl: string;
  expiresInMinutes: number;
};

type EmailMessage = {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type EmailTransport = {
  sendMail(message: EmailMessage): Promise<unknown>;
};

const createSmtpTransport = (): EmailTransport => {
  const auth = env.SMTP_USER && env.SMTP_PASS
    ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
    : undefined;

  return createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    ...(auth ? { auth } : {}),
  });
};

export class EmailService {
  constructor(
    private readonly transport: EmailTransport = createSmtpTransport(),
    private readonly from: string = env.SMTP_FROM
  ) {}

  async sendPasswordResetEmail(
    input: PasswordResetEmail
  ): Promise<void> {
    const text = [
      "Hello,",
      "",
      "We received a request to reset your Abhivyakti password.",
      `Use this link to choose a new password: ${input.resetUrl}`,
      `This link expires in ${input.expiresInMinutes} minutes.`,
      "",
      "If you did not request a password reset, you can ignore this email. Your password will not change.",
      "",
      "Abhivyakti",
    ].join("\n");

    const html = `
      <div style="font-family: Arial, sans-serif; color: #29251f; line-height: 1.6; max-width: 560px; margin: 0 auto;">
        <h1 style="color: #c47b16;">Abhivyakti</h1>
        <p>We received a request to reset your password.</p>
        <p><a href="${input.resetUrl}" style="display: inline-block; background: #d98b1d; color: #ffffff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">Reset password</a></p>
        <p>This link expires in ${input.expiresInMinutes} minutes.</p>
        <p>If you did not request a password reset, you can ignore this email. Your password will not change.</p>
      </div>
    `;

    await this.transport.sendMail({
      from: this.from,
      to: input.to,
      subject: "Reset your Abhivyakti password",
      text,
      html,
    });
  }
}
