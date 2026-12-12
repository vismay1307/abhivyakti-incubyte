import { describe, expect, it, vi } from "vitest";
import { generateOtp, hashOtp, verifyOtpHash } from "../../../src/utils/otp.js";

describe("OTP cryptographic utilities", () => {
  it.each([
    [0, "000000"],
    [7, "000007"],
    [42, "000042"],
    [999999, "999999"],
  ])("formats random integer %i as a six-digit OTP", (value, expected) => {
    const randomInt = vi.fn((_min: number, _max: number): number => value);

    expect(generateOtp(randomInt)).toBe(expected);
    expect(randomInt).toHaveBeenCalledWith(0, 1_000_000);
  });

  it("returns a six-digit numeric OTP from the default secure generator", () => {
    expect(generateOtp()).toMatch(/^\d{6}$/);
  });

  it("stores an HMAC-SHA256 hash rather than the plaintext OTP", () => {
    const hash = hashOtp("dedicated-otp-secret-with-at-least-32-bytes", {
      challengeId: "challenge-123",
      purpose: "login",
      otp: "004207",
    });

    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toContain("004207");
  });

  it("binds hashes to the challenge and OTP purpose", () => {
    const secret = "dedicated-otp-secret-with-at-least-32-bytes";
    const hash = hashOtp(secret, {
      challengeId: "challenge-123",
      purpose: "login",
      otp: "004207",
    });

    expect(verifyOtpHash(secret, hash, {
      challengeId: "challenge-123",
      purpose: "login",
      otp: "004207",
    })).toBe(true);
    expect(verifyOtpHash(secret, hash, {
      challengeId: "another-challenge",
      purpose: "login",
      otp: "004207",
    })).toBe(false);
    expect(verifyOtpHash(secret, hash, {
      challengeId: "challenge-123",
      purpose: "registration",
      otp: "004207",
    })).toBe(false);
    expect(verifyOtpHash(secret, hash, {
      challengeId: "challenge-123",
      purpose: "login",
      otp: "004208",
    })).toBe(false);
  });
});
