export type UserRole = "customer" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthClaims {
  userId: string;
  role: UserRole;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginData {
  token: string;
  user: User;
}

export interface OtpChallenge {
  challengeId: string;
  email?: string;
  purpose?: "registration" | "login" | "password_reset";
}

export interface LoginChallenge extends OtpChallenge {
  purpose: "registration" | "login";
}

export interface RegisterResponse {
  success: true;
  message: string;
  data: OtpChallenge;
}

export interface LoginResponse {
  success: true;
  message: string;
  data: LoginChallenge;
}

export interface AuthMeResponse {
  success: true;
  data: AuthClaims;
}

export interface AuthUser {
  id: string;
  role: UserRole;
  name?: string;
  email?: string;
}

export type AuthStatus =
  | "checking"
  | "authenticated"
  | "anonymous"
  | "error";
