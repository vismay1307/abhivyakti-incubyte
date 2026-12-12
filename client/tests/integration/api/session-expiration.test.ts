import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { http, HttpResponse } from "msw";
import {
  corsHeaders,
  mockCorsPreflight,
} from "../../mocks/cors";
import { server } from "../../mocks/server";

import { env } from "../../../src/config/env";

import { apiClient } from "../../../src/api/client";

import {
  getToken,
  saveToken,
} from "../../../src/utils/token-storage";

import {
  subscribeToSessionExpiration,
} from "../../../src/utils/session-events";

const BASE_URL = env.VITE_API_URL;

describe("Session Expiration", () => {
  it("should invalidate the current session on a protected 401 response", async () => {
    saveToken("expired-token");

    const listener = vi.fn();

    const unsubscribe =
      subscribeToSessionExpiration(listener);

    try {
      server.use(
        http.get(`${BASE_URL}/events`, () =>
          HttpResponse.json(
            { success: false },
            { status: 401 }
          )
        )
      );

      await expect(
        apiClient.get("/events")
      ).rejects.toMatchObject({
        response: { status: 401 },
      });

      expect(getToken()).toBeNull();

      expect(listener).toHaveBeenCalledOnce();
    } finally {
      unsubscribe();
    }
  });

  it.each(["login", "register"])(
    "should not invalidate a session on a public %s request",
    async (endpoint) => {
      saveToken("existing-token");

      const listener = vi.fn();

      const unsubscribe =
        subscribeToSessionExpiration(listener);

      try {
        server.use(
          http.post(
            `${BASE_URL}/auth/${endpoint}`,
            () =>
              HttpResponse.json(
                { success: false },
                { status: 401 }
              )
          )
        );

        await expect(
          apiClient.post(`/auth/${endpoint}`, {})
        ).rejects.toMatchObject({
          response: { status: 401 },
        });

        expect(getToken()).toBe("existing-token");

        expect(listener).not.toHaveBeenCalled();
      } finally {
        unsubscribe();
      }
    }
  );

  it.each([403, 404, 409, 429, 500, 503])(
    "should preserve authentication after HTTP %s",
    async (status) => {
      saveToken("valid-token");

      const listener = vi.fn();

      const unsubscribe =
        subscribeToSessionExpiration(listener);

      try {
        server.use(
          http.get(`${BASE_URL}/events`, () =>
            HttpResponse.json(
              { success: false },
              { status }
            )
          )
        );

        await expect(
          apiClient.get("/events")
        ).rejects.toMatchObject({
          response: { status },
        });

        expect(getToken()).toBe("valid-token");

        expect(listener).not.toHaveBeenCalled();
      } finally {
        unsubscribe();
      }
    }
  );

  it("should preserve authentication after network errors", async () => {
    saveToken("valid-token");

    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.error()
      )
    );

    await expect(
      apiClient.get("/events")
    ).rejects.toBeDefined();

    expect(getToken()).toBe("valid-token");
  });

  it("should not invalidate a newer session because of an old request", async () => {
    saveToken("old-token");

    let releaseRequest!: () => void;

    let notifyStarted!: () => void;

    const started = new Promise<void>((resolve) => {
      notifyStarted = resolve;
    });

    const pending = new Promise<void>((resolve) => {
      releaseRequest = resolve;
    });

    const listener = vi.fn();

    const unsubscribe =
      subscribeToSessionExpiration(listener);

    try {
      server.use(
        http.get(`${BASE_URL}/events`, async () => {
          notifyStarted();

          await pending;

          return HttpResponse.json(
            { success: false },
            { status: 401 }
          );
        })
      );

      const request = apiClient.get("/events");

      const assertion = expect(request)
        .rejects.toMatchObject({
          response: { status: 401 },
        });

      await started;

      saveToken("new-token");

      releaseRequest();

      await assertion;

      expect(getToken()).toBe("new-token");

      expect(listener).not.toHaveBeenCalled();
    } finally {
      releaseRequest();
      unsubscribe();
    }
  });

  it("should invalidate a session only once for simultaneous 401 responses", async () => {
    saveToken("expired-token");

    const listener = vi.fn();

    const unsubscribe =
      subscribeToSessionExpiration(listener);

    try {
      server.use(
        http.get(`${BASE_URL}/events`, () =>
          HttpResponse.json(
            { success: false },
            { status: 401 }
          )
        )
      );

      await Promise.allSettled([
        apiClient.get("/events"),
        apiClient.get("/events"),
        apiClient.get("/events"),
      ]);

      expect(getToken()).toBeNull();

      expect(listener).toHaveBeenCalledOnce();
    } finally {
      unsubscribe();
    }
  });

 it("should ignore a 401 response from an external origin", async () => {
  saveToken("valid-token");

  const listener = vi.fn();

  const unsubscribe =
    subscribeToSessionExpiration(listener);

  try {
    server.use(
      mockCorsPreflight(
        "https://external.example.com/resource"
      ),

      http.get(
        "https://external.example.com/resource",
        () =>
          HttpResponse.json(
            { success: false },
            {
              status: 401,
              headers: corsHeaders,
            }
          )
      )
    );

    await expect(
      apiClient.get(
        "https://external.example.com/resource",
        {
          headers: {
            Authorization: "Bearer valid-token",
          },
        }
      )
    ).rejects.toMatchObject({
      response: {
        status: 401,
      },
    });

    expect(getToken()).toBe("valid-token");

    expect(listener).not.toHaveBeenCalled();
  } finally {
    unsubscribe();
  }
});
});