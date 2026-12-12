import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "../../mocks/server";
import { env } from "../../../src/config/env";
import { verifyRegistrationOtp, verifyLoginOtp, resendOtp, verifyPasswordResetOtp, resetPasswordWithToken } from "../../../src/api/auth.api";

const BASE_URL = env.VITE_API_URL;

describe("OTP authentication API", () => {
  it("verifies registration and returns no authentication token", async () => {
    server.use(http.post(`${BASE_URL}/auth/register/verify`, async ({ request }) => {
      expect(await request.json()).toEqual({ challengeId: "registration-challenge", otp: "000042" });
      return HttpResponse.json({ success: true, data: { verified: true } });
    }));
    await expect(verifyRegistrationOtp({ challengeId: "registration-challenge", otp: "000042" })).resolves.toMatchObject({ verified: true });
  });

  it("verifies login OTP and returns the session token only after verification", async () => {
    server.use(http.post(`${BASE_URL}/auth/login/verify`, () => HttpResponse.json({ success: true, data: { token: "jwt-after-otp", user: { id: "u1", name: "User", email: "user@example.com", role: "customer" } } })));
    await expect(verifyLoginOtp({ challengeId: "login-challenge", otp: "123456" })).resolves.toMatchObject({ token: "jwt-after-otp" });
  });

  it("resends only using an existing challenge context", async () => {
    server.use(http.post(`${BASE_URL}/auth/otp/resend`, async ({ request }) => {
      expect(await request.json()).toEqual({ challengeId: "challenge-1" });
      return HttpResponse.json({ success: true });
    }));
    await expect(resendOtp({ challengeId: "challenge-1" })).resolves.toBeUndefined();
  });

  it("exchanges password-reset OTP for an opaque reset authorization", async () => {
    server.use(http.post(`${BASE_URL}/auth/password-reset/verify`, () => HttpResponse.json({ success: true, data: { resetToken: "opaque-one-time-reset-authorization" } })));
    await expect(verifyPasswordResetOtp({ challengeId: "reset-challenge", otp: "123456" })).resolves.toMatchObject({ resetToken: expect.any(String) });
  });

  it("submits reset authorization with the new password and does not log in", async () => {
    server.use(http.post(`${BASE_URL}/auth/reset-password`, async ({ request }) => {
      expect(await request.json()).toEqual({ token: "opaque-reset-authorization", password: "NewPassword123" });
      return HttpResponse.json({ success: true });
    }));
    await expect(resetPasswordWithToken({ token: "opaque-reset-authorization", password: "NewPassword123" })).resolves.toBeUndefined();
  });
});
