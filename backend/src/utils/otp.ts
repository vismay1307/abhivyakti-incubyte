import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export type OtpPurpose = "registration" | "login" | "password_reset";
export type OtpHashInput = { challengeId: string; purpose: OtpPurpose; otp: string };

export const generateOtp = (secureRandomInt: (min: number, max: number) => number = randomInt): string =>
  secureRandomInt(0, 1_000_000).toString().padStart(6, "0");

export const hashOtp = (secret: string, input: OtpHashInput): string =>
  createHmac("sha256", secret)
    .update(`${input.challengeId}:${input.purpose}:${input.otp}`)
    .digest("hex");

export const verifyOtpHash = (secret: string, expectedHash: string, input: OtpHashInput): boolean => {
  const actual = Buffer.from(hashOtp(secret, input), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};
