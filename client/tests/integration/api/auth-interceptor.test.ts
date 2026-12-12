import { describe, expect, it } from "vitest";

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";

import { apiClient } from "../../../src/api/client";

import {
  corsHeaders,
  mockCorsPreflight,
} from "../../mocks/cors";

import { env } from "../../../src/config/env";

import {
  saveToken,
  getToken,
  removeToken,
} from "../../../src/utils/token-storage";

const BASE_URL = env.VITE_API_URL;

const EXTERNAL_URL =
  "https://external.example.com/resource";

describe("Axios Authentication Interceptor", () => {
  it("should attach the stored Bearer token", async () => {
    saveToken("mock-token");

    server.use(
      http.get(
        `${BASE_URL}/events`,
        ({ request }) => {
          expect(
            request.headers.get("Authorization")
          ).toBe("Bearer mock-token");

          return HttpResponse.json({
            success: true,
            data: [],
          });
        }
      )
    );

    await apiClient.get("/events");
  });

  it("should not attach a token when none exists", async () => {
    server.use(
      http.get(
        `${BASE_URL}/events`,
        ({ request }) => {
          expect(
            request.headers.get("Authorization")
          ).toBeNull();

          return HttpResponse.json({
            success: true,
            data: [],
          });
        }
      )
    );

    await apiClient.get("/events");
  });

  it("should read the latest token for every request", async () => {
    saveToken("old-token");

    server.use(
      http.get(
        `${BASE_URL}/events`,
        ({ request }) =>
          HttpResponse.json({
            authorization:
              request.headers.get("Authorization"),
          })
      )
    );

    const first = await apiClient.get("/events");

    expect(first.data.authorization).toBe(
      "Bearer old-token"
    );

    saveToken("new-token");

    const second = await apiClient.get("/events");

    expect(second.data.authorization).toBe(
      "Bearer new-token"
    );
  });

  it("should stop attaching tokens after logout", async () => {
    saveToken("mock-token");

    removeToken();

    server.use(
      http.get(
        `${BASE_URL}/events`,
        ({ request }) => {
          expect(
            request.headers.get("Authorization")
          ).toBeNull();

          return HttpResponse.json({
            success: true,
          });
        }
      )
    );

    await apiClient.get("/events");
  });

  it.each(["login", "register", "forgot-password"])(
    "should not attach stored tokens to the %s endpoint",
    async (endpoint) => {
      saveToken("mock-token");

      server.use(
        http.post(
          `${BASE_URL}/auth/${endpoint}`,
          ({ request }) => {
            expect(
              request.headers.get("Authorization")
            ).toBeNull();

            return HttpResponse.json({
              success: true,
            });
          }
        )
      );

      await apiClient.post(
        `/auth/${endpoint}`,
        {}
      );
    }
  );

  it("should not expire the current session after a 401 from Forgot Password", async () => {
    saveToken("existing-session-token");
    server.use(
      http.post(
        `${BASE_URL}/auth/forgot-password`,
        () => HttpResponse.json(
          {
            success: false,
            error: { code: "UNAUTHORIZED", message: "Unauthorized" },
          },
          { status: 401 }
        )
      )
    );

    await expect(
      apiClient.post("/auth/forgot-password", {
        email: "customer@example.com",
      })
    ).rejects.toMatchObject({ response: { status: 401 } });

    expect(getToken()).toBe("existing-session-token");
  });

  it("should preserve an explicit Authorization header", async () => {
    saveToken("stored-token");

    server.use(
      http.get(
        `${BASE_URL}/auth/me`,
        ({ request }) => {
          expect(
            request.headers.get("Authorization")
          ).toBe("Bearer explicit-token");

          return HttpResponse.json({
            success: true,
          });
        }
      )
    );

    await apiClient.get("/auth/me", {
      headers: {
        Authorization: "Bearer explicit-token",
      },
    });
  });

  it("should not leak stored tokens to external origins", async () => {
    saveToken("secret-token");

    server.use(
      // Handle cross-origin OPTIONS requests.
      mockCorsPreflight(EXTERNAL_URL),

      http.get(
        EXTERNAL_URL,
        ({ request }) => {
          return HttpResponse.json(
            {
              success: true,
              authorization:
                request.headers.get("Authorization"),
            },
            {
              headers: corsHeaders,
            }
          );
        }
      )
    );

    const response = await apiClient.get(
      EXTERNAL_URL
    );

    // Ensure the external request succeeded.
    expect(response.status).toBe(200);

    expect(response.data.success).toBe(true);

    // Ensure the stored JWT was not leaked.
    expect(
      response.data.authorization
    ).toBeNull();
  });

  it("should not attach stored tokens when baseURL is overridden", async () => {
    saveToken("secret-token");

    server.use(
      // Handle cross-origin OPTIONS requests.
      mockCorsPreflight(EXTERNAL_URL),

      http.get(
        EXTERNAL_URL,
        ({ request }) => {
          return HttpResponse.json(
            {
              success: true,
              authorization:
                request.headers.get("Authorization"),
            },
            {
              headers: corsHeaders,
            }
          );
        }
      )
    );

    const response = await apiClient.get(
      "/resource",
      {
        baseURL: "https://external.example.com",
      }
    );

    // Ensure the external request succeeded.
    expect(response.status).toBe(200);

    expect(response.data.success).toBe(true);

    // Ensure overriding baseURL does not leak JWT.
    expect(
      response.data.authorization
    ).toBeNull();
  });
});
