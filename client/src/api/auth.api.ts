import { apiClient } from "./client";
import type { RegisterRequest, RegisterResponse, LoginRequest, LoginResponse, AuthMeResponse, LoginData, User, OtpChallenge } from "../types/auth.types";

export async function registerUser(input: RegisterRequest): Promise<OtpChallenge> {
  const response = await apiClient.post<RegisterResponse>("/auth/register", { name: input.name, email: input.email, password: input.password });
  return response.data.data;
}

export async function verifyRegistrationOtp(input: { challengeId: string; otp: string }): Promise<{ verified: true }> {
  const response = await apiClient.post("/auth/register/verify", input);
  return response.data.data;
}

export async function loginUser(input: LoginRequest): Promise<import("../types/auth.types").LoginChallenge> {
  const response = await apiClient.post<LoginResponse>("/auth/login", { email: input.email, password: input.password });
  return response.data.data;
}

export async function verifyLoginOtp(input: { challengeId: string; otp: string }): Promise<LoginData> {
  const response = await apiClient.post<{ success: true; data: LoginData }>("/auth/login/verify", input);
  return response.data.data;
}

export async function resendOtp(input: { challengeId: string }): Promise<OtpChallenge> {
  const response = await apiClient.post<{ success: true; data: OtpChallenge }>("/auth/otp/resend", input);
  return response.data.data;
}

export async function requestPasswordReset(input: { email: string }): Promise<OtpChallenge> {
  const response = await apiClient.post<{ success: true; data: OtpChallenge }>("/auth/forgot-password", input);
  return response.data.data;
}

export async function verifyPasswordResetOtp(input: { challengeId: string; otp: string }): Promise<{ resetToken: string }> {
  const response = await apiClient.post<{ success: true; data: { resetToken: string } }>("/auth/password-reset/verify", input);
  return response.data.data;
}

export async function resetPasswordWithToken(input: { token: string; password: string }): Promise<void> {
  await apiClient.post("/auth/reset-password", input);
}

export async function getCurrentUser(
  token: string
): Promise<User> {
  const response = await apiClient.get<AuthMeResponse>(
    "/auth/me",
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data.data;
}
