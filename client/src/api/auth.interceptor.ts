import type {
  AxiosInstance,
  InternalAxiosRequestConfig,
} from "axios";

import { isAxiosError } from "axios";

import {
  getToken,
  removeToken,
} from "../utils/token-storage";

import {
  notifySessionExpiration,
} from "../utils/session-events";

export function attachAuthInterceptor(
  client: AxiosInstance,
  trustedBaseURL: string
): void {
  const trustedURL = new URL(trustedBaseURL);

  const basePath = trustedURL.pathname.replace(
    /\/+$/,
    ""
  );

  const publicAuthPaths = new Set([
    `${basePath}/auth/login`,
    `${basePath}/auth/register`,
    `${basePath}/auth/forgot-password`,
    `${basePath}/auth/reset-password`,
    `${basePath}/auth/register/verify`,
    `${basePath}/auth/login/verify`,
    `${basePath}/auth/otp/resend`,
    `${basePath}/auth/password-reset/verify`,
  ]);

  function isProtectedApiRequest(
    config: InternalAxiosRequestConfig
  ): boolean {
    try {
      const requestURL = new URL(
        client.getUri(config),
        trustedURL
      );

      if (
        requestURL.origin !== trustedURL.origin
      ) {
        return false;
      }

      const requestPath =
        requestURL.pathname.replace(/\/+$/, "");

      const isApiPath =
        requestPath === basePath ||
        requestPath.startsWith(`${basePath}/`);

      if (!isApiPath) {
        return false;
      }

      return !publicAuthPaths.has(requestPath);
    } catch {
      return false;
    }
  }

  // REQUEST INTERCEPTOR
  client.interceptors.request.use((config) => {
    if (!isProtectedApiRequest(config)) {
      return config;
    }

    if (config.headers.has("Authorization")) {
      return config;
    }

    const token = getToken();

    if (token) {
      config.headers.set(
        "Authorization",
        `Bearer ${token}`
      );
    }

    return config;
  });

  // RESPONSE INTERCEPTOR
  client.interceptors.response.use(
    (response) => response,

    (error: unknown) => {
      if (
        !isAxiosError(error) ||
        error.response?.status !== 401 ||
        !error.config
      ) {
        return Promise.reject(error);
      }

      if (!isProtectedApiRequest(error.config)) {
        return Promise.reject(error);
      }

      const currentToken = getToken();

      const requestAuthorization =
        error.config.headers.get("Authorization");

      // Ignore anonymous requests and stale sessions.
      if (
        !currentToken ||
        requestAuthorization !==
          `Bearer ${currentToken}`
      ) {
        return Promise.reject(error);
      }

      try {
        removeToken();
      } catch {
        // Token storage blocks reuse in this instance.
      }

      notifySessionExpiration();

      // Preserve the original API error.
      return Promise.reject(error);
    }
  );
}
