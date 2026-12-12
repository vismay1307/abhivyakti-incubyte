import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmailService } from "../../../src/services/email.service.js";

describe("EmailService", () => {
  const sendMail = vi.fn(async (_message: {
    from: string;
    to: string;
    subject: string;
    text: string;
    html: string;
  }) => ({ messageId: "test-message-id" }));
  let emailService: EmailService;

  beforeEach(() => {
    vi.clearAllMocks();
    sendMail.mockResolvedValue({ messageId: "test-message-id" });
    emailService = new EmailService({ sendMail });
  });

  it("sends a professional password reset email with its recipient and reset link", async () => {
    const resetUrl = "https://abhivyakti.example/reset-password?token=one-time-token";

    await emailService.sendPasswordResetEmail({
      to: "customer@example.com",
      resetUrl,
      expiresInMinutes: 15,
    });

    expect(sendMail).toHaveBeenCalledOnce();
    const [message] = sendMail.mock.calls[0] ?? [];
    if (!message) throw new Error("Email was not sent");
    expect(message).toMatchObject({
      to: "customer@example.com",
      subject: expect.stringContaining("Abhivyakti"),
    });
    expect(message.text).toContain(resetUrl);
    expect(message.html).toContain(resetUrl);
    expect(message.text).toContain("15 minutes");
    expect(message.html).toContain("15 minutes");
    expect(message.text).toMatch(/security|did not request/i);
    expect(message.html).toMatch(/security|did not request/i);
  });

  it("propagates SMTP delivery failures to the caller", async () => {
    const smtpError = new Error("SMTP unavailable");
    sendMail.mockRejectedValueOnce(smtpError);

    await expect(emailService.sendPasswordResetEmail({
      to: "customer@example.com",
      resetUrl: "https://abhivyakti.example/reset-password?token=one-time-token",
      expiresInMinutes: 15,
    })).rejects.toBe(smtpError);
  });
});
