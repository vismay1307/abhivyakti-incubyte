import {
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
  type ReactNode,
} from "react";

import { useQueryClient } from "@tanstack/react-query";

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

  // Logout and clear private cached data.
  const logout = useCallback(() => {
    sessionVersion.current += 1;

    try {
      removeToken();

      setStatus("anonymous");
    } catch (error) {
      setStatus("error");

      throw error;
    } finally {
      queryClient.clear();

      setUser(null);
    }
  }, [queryClient]);

  // Verify a specific token with the backend.
  const verifySession = useCallback(
    async (token: string) => {
      const version = ++sessionVersion.current;

      try {
        const claims = await getCurrentUser(token);

        // Ignore outdated verification responses.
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

        // Preserve token during temporary failures.
        setUser(null);

        setStatus("error");
      }
    },
    [logout]
  );

  // Verify the existing session on application mount.
  useEffect(() => {
    const token = getToken();

    if (token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void verifySession(token);
    }

    return () => {
      // Invalidate pending authentication operations.
      sessionVersion.current += 1;
    };
  }, [verifySession]);

  // Manually retry session verification.
  const retrySession = useCallback(async () => {
    const token = getToken();

    if (!token) {
      sessionVersion.current += 1;

      setUser(null);

      setStatus("anonymous");

      return;
    }

    setUser(null);

    setStatus("checking");

    await verifySession(token);
  }, [verifySession]);

  // Authenticate using the login API.
  const login = useCallback(
    async (credentials: LoginRequest) => {
      const version = ++sessionVersion.current;

      const result = await loginUser(credentials);

      // Ignore outdated login responses.
      if (version !== sessionVersion.current) {
        return;
      }

      // Persist token before authenticating.
      saveToken(result.token);

      // Remove cached data from previous sessions.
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

      retrySession,
    }),
    [
      user,
      status,
      login,
      logout,
      retrySession,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}