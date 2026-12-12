import { createTransport } from "nodemailer";
import { env } from "../config/index.js";
import type { OtpPurpose } from "../utils/otp.js";

type EmailMessage = { from: string; to: string; subject: string; text: string; html: string };
export type EmailTransport = { sendMail(message: EmailMessage): Promise<unknown> };
export type OtpEmail = { to: string; otp: string; purpose: OtpPurpose; expiresInMinutes: number };

const createSmtpTransport = (): EmailTransport => {
  const auth = env.SMTP_USER && env.SMTP_PASS ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined;
  return createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_SECURE, ...(auth ? { auth } : {}) });
};

const purposeText: Record<OtpPurpose, { subject: string; action: string }> = {
  registration: { subject: "Verify your Abhivyakti email", action: "verify your email address" },
  login: { subject: "Your Abhivyakti login code", action: "sign in to your account" },
  password_reset: { subject: "Reset your Abhivyakti password", action: "reset your password" },
};

export class EmailService {
  constructor(private readonly transport: EmailTransport = createSmtpTransport(), private readonly from: string = env.SMTP_FROM) {}

  async sendOtpEmail(input: OtpEmail): Promise<void> {
    const { subject, action } = purposeText[input.purpose];
    const text = ["Hello,", "", `Use this code to ${action}:`, input.otp, `This code expires in ${input.expiresInMinutes} minutes.`, "", "If you did not request this code, you can ignore this email.", "", "Abhivyakti"].join("\n");
    const html = `<div style="font-family: Arial, sans-serif; color: #29251f; line-height: 1.6; max-width: 560px; margin: 0 auto;"><h1 style="color: #c47b16;">Abhivyakti</h1><p>Use this code to ${action}:</p><p style="font-size: 28px; font-weight: bold; letter-spacing: 8px;">${input.otp}</p><p>This code expires in ${input.expiresInMinutes} minutes.</p><p>If you did not request this code, you can ignore this email.</p></div>`;
    await this.transport.sendMail({ from: this.from, to: input.to, subject, text, html });
  }
}
