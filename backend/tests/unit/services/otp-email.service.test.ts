import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmailService } from "../../../src/services/email.service.js";

describe("OTP email delivery", () => {
  const sendMail = vi.fn(async (_message: { to: string; subject: string; text: string; html: string }) => ({ messageId: "otp-test" }));
  let service: EmailService;

  beforeEach(() => {
    vi.clearAllMocks();
    sendMail.mockResolvedValue({ messageId: "otp-test" });
    service = new EmailService({ sendMail });
  });

  it.each([
    ["registration", "Verify your Abhivyakti email"],
    ["login", "Your Abhivyakti login code"],
    ["password_reset", "Reset your Abhivyakti password"],
  ] as const)("sends a purpose-specific %s OTP without including a link", async (purpose, subject) => {
    await service.sendOtpEmail({ to: "member@example.com", otp: "004207", purpose, expiresInMinutes: 5 });
    expect(sendMail).toHaveBeenCalledOnce();
    const [message] = sendMail.mock.calls[0] ?? [];
    expect(message).toMatchObject({ to: "member@example.com", subject });
    expect(message?.text).toContain("004207");
    expect(message?.html).toContain("004207");
    expect(message?.text).toContain("5 minutes");
    expect(message?.html).toContain("5 minutes");
    expect(message?.text).not.toMatch(/https?:\/\//i);
    expect(message?.html).not.toMatch(/<a\b/i);
  });

  it("propagates SMTP failures so the workflow can apply its safe response", async () => {
    const error = new Error("SMTP unavailable");
    sendMail.mockRejectedValueOnce(error);
    await expect(service.sendOtpEmail({ to: "member@example.com", otp: "123456", purpose: "login", expiresInMinutes: 5 })).rejects.toBe(error);
  });
});
