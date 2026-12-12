import {
  useState,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

import {
  useQueryClient,
} from "@tanstack/react-query";

import { AuthContext } from "../context/AuthContext";

import { loginUser } from "../api/auth.api";

import {
  saveToken,
  removeToken,
} from "../utils/token-storage";

import type {
  AuthUser,
  AuthStatus,
  LoginRequest,
} from "../types/auth.types";

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const queryClient = useQueryClient();

  const [user, setUser] =
    useState<AuthUser | null>(null);

  const [status, setStatus] =
    useState<AuthStatus>("anonymous");

  const sessionVersion = useRef(0);

  const login = useCallback(
    async (credentials: LoginRequest) => {
      const version = ++sessionVersion.current;

      const result = await loginUser(credentials);

      // Ignore an outdated login response.
      if (version !== sessionVersion.current) {
        return;
      }

      // Persist token before authenticating user.
      saveToken(result.token);

      // Remove cached data from previous sessions.
      queryClient.clear();

      setUser(result.user);

      setStatus("authenticated");
    },
    [queryClient]
  );

  const logout = useCallback(() => {
    // Invalidate pending authentication operations.
    sessionVersion.current += 1;

    try {
      removeToken();
    } finally {
      queryClient.clear();

      setUser(null);

      setStatus("anonymous");
    }
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user,

      status,

      isAuthenticated:
        status === "authenticated",

      isLoading:
        status === "checking",

      login,

      logout,
    }),
    [user, status, login, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}