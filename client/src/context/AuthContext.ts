import { createContext } from "react";

import type {
  AuthUser,
  AuthStatus,
  LoginRequest,
  LoginData,
  LoginChallenge,
} from "../types/auth.types";

export interface AuthContextValue {
  user: AuthUser | null;

  status: AuthStatus;

  isAuthenticated: boolean;

  isLoading: boolean;

  login: (credentials: LoginRequest) => Promise<LoginChallenge>;

  completeLogin: (result: LoginData) => void;

  logout: () => void;

  retrySession: () => Promise<void>;
}

export const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined
  );
