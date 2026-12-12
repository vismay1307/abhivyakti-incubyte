import {
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
  type ReactNode,
} from "react";

import {
  useQueryClient,
} from "@tanstack/react-query";

import { AuthContext } from "../context/AuthContext";

import {
  loginUser,
  getCurrentUser,
} from "../api/auth.api";

import {
  getToken,
  saveToken,
  removeToken,
} from "../utils/token-storage";

import { getHttpStatus } from "../utils/api-error";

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
    useState<AuthStatus>(() =>
      getToken()
        ? "checking"
        : "anonymous"
    );

  const sessionVersion = useRef(0);

  const logout = useCallback(() => {
    sessionVersion.current += 1;

    try {
      removeToken();

      setStatus("anonymous");
    } catch (error) {
      // Do not claim successful logout if
      // the persisted token could not be removed.
      setStatus("error");

      throw error;
    } finally {
      queryClient.clear();

      setUser(null);
    }
  }, [queryClient]);

  const verifySession = useCallback(async () => {
    const version = ++sessionVersion.current;

    const token = getToken();

    if (!token) {
      setUser(null);

      setStatus("anonymous");

      return;
    }

    setStatus("checking");

    setUser(null);

    try {
      const claims = await getCurrentUser(token);

      // Ignore outdated verification results.
      if (version !== sessionVersion.current) {
        return;
      }

      setUser({
        id: claims.userId,
        role: claims.role,
      });

      setStatus("authenticated");
    } catch (error) {
      if (version !== sessionVersion.current) {
        return;
      }

      if (getHttpStatus(error) === 401) {
        try {
          logout();
        } catch {
          // Logout already sets the error state.
        }

        return;
      }

      // Preserve the token on temporary failures.
      setUser(null);

      setStatus("error");
    }
  }, [logout]);

  useEffect(() => {
    void verifySession();

    return () => {
      // Invalidate pending operations on cleanup.
      sessionVersion.current += 1;
    };
  }, [verifySession]);

  const login = useCallback(
    async (credentials: LoginRequest) => {
      const version = ++sessionVersion.current;

      const result = await loginUser(credentials);

      if (version !== sessionVersion.current) {
        return;
      }

      saveToken(result.token);

      queryClient.clear();

      setUser(result.user);

      setStatus("authenticated");
    },
    [queryClient]
  );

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

      retrySession: verifySession,
    }),
    [
      user,
      status,
      login,
      logout,
      verifySession,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}