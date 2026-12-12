import { apiClient } from "./client";

import type {
  RegisterRequest,
  RegisterResponse,
  LoginRequest,
  LoginResponse,
  AuthMeResponse,
  User,
  LoginData,
  AuthClaims,
} from "../types/auth.types";

export async function registerUser(
  input: RegisterRequest
): Promise<User> {
  const { name, email, password } = input;

  const response =
    await apiClient.post<RegisterResponse>(
      "/auth/register",
      {
        name,
        email,
        password,
      }
    );

  return response.data.data;
}

export async function loginUser(
  input: LoginRequest
): Promise<LoginData> {
  const { email, password } = input;

  const response =
    await apiClient.post<LoginResponse>(
      "/auth/login",
      {
        email,
        password,
      }
    );

  return response.data.data;
}

export async function requestPasswordReset(
  input: { email: string }
): Promise<void> {
  await apiClient.post(
    "/auth/forgot-password",
    { email: input.email }
  );
}

export async function getCurrentUser(
  token: string
): Promise<AuthClaims> {
  const response =
    await apiClient.get<AuthMeResponse>(
      "/auth/me",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

  return response.data.data;
}
