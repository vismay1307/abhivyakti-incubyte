import type { AxiosInstance } from "axios";

import { getToken } from "../utils/token-storage";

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
  ]);

  client.interceptors.request.use((config) => {
    const requestURL = new URL(
      client.getUri(config)
    );

    // Never automatically attach stored tokens
    // to another origin.
    if (requestURL.origin !== trustedURL.origin) {
      return config;
    }

    const requestPath = requestURL.pathname.replace(
      /\/+$/,
      ""
    );

    // Restrict automatic authentication to our API.
    if (
      requestPath !== basePath &&
      !requestPath.startsWith(`${basePath}/`)
    ) {
      return config;
    }

    // Public authentication endpoints do not need
    // an existing authentication token.
    if (publicAuthPaths.has(requestPath)) {
      return config;
    }

    // Preserve explicitly supplied credentials.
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
}