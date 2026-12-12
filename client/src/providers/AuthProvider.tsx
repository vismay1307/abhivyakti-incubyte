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

import {
  subscribeToSessionExpiration,
} from "../utils/session-events";

import { getHttpStatus } from "../utils/api-error";

import type {
  AuthUser,
  AuthStatus,
  LoginRequest,
  LoginData,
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

  // Track failed logout operations.
  const logoutFailed = useRef(false);

  const clearPrivateData = useCallback(() => {
    void queryClient.cancelQueries();

    queryClient.clear();
  }, [queryClient]);

  const logout = useCallback(() => {
    sessionVersion.current += 1;

    try {
      removeToken();

      logoutFailed.current = false;

      setStatus("anonymous");
    } catch (error) {
      logoutFailed.current = true;

      setStatus("error");

      throw error;
    } finally {
      clearPrivateData();

      setUser(null);
    }
  }, [clearPrivateData]);

  // Listen for session expiration from Axios.
  useEffect(() => {
    const unsubscribe =
      subscribeToSessionExpiration(() => {
        try {
          logout();
        } catch {
          // Logout already sets the error state.
        }
      });

    return unsubscribe;
  }, [logout]);

  const verifySession = useCallback(
    async (token: string) => {
      const version = ++sessionVersion.current;

      try {
        const claims = await getCurrentUser(token);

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
            // Logout already handles failure.
          }

          return;
        }

        setUser(null);

        setStatus("error");
      }
    },
    [logout]
  );

useEffect(() => {
  let cancelled = false;

  const token = getToken();

  // Capture the current authentication operation.
  const scheduledVersion = sessionVersion.current;

  if (token) {
    queueMicrotask(() => {
      // Do not start verification after cleanup.
      if (cancelled) {
        return;
      }

      // Do not override a newer login or logout.
      if (scheduledVersion !== sessionVersion.current) {
        return;
      }

      // Do not verify an outdated token.
      if (getToken() !== token) {
        return;
      }

      void verifySession(token);
    });
  }

  return () => {
    cancelled = true;

    sessionVersion.current += 1;
  };
}, [verifySession]);
  const retrySession = useCallback(async () => {
    // A failed logout must not restore an old token.
    if (logoutFailed.current) {
      try {
        logout();
      } catch {
        // Remain in the error state.
      }

      return;
    }

    const token = getToken();

    if (!token) {
      sessionVersion.current += 1;

      clearPrivateData();

      setUser(null);

      setStatus("anonymous");

      return;
    }

    setUser(null);

    setStatus("checking");

    await verifySession(token);
  }, [
    verifySession,
    logout,
    clearPrivateData,
  ]);

  const login = useCallback(
    async (credentials: LoginRequest) => {
      return loginUser(credentials);
    }, []
  );

  const completeLogin = useCallback((result: LoginData) => {
    sessionVersion.current += 1;
    saveToken(result.token);
    logoutFailed.current = false;
    clearPrivateData();
    setUser(result.user);
    setStatus("authenticated");
  }, [clearPrivateData]);

  const value = useMemo(
    () => ({
      user,

      status,

      isAuthenticated:
        status === "authenticated",

      isLoading:
        status === "checking",

      login,

      completeLogin,

      logout,

      retrySession,
    }),
    [
      user,
      status,
      login,
      completeLogin,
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
