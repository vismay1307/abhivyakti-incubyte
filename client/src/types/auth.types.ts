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

export interface RegisterResponse {
  success: true;
  message: string;
  data: User;
}

export interface LoginResponse {
  success: true;
  message: string;
  data: LoginData;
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