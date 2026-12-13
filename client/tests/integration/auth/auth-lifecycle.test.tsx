import {
  describe,
  expect,
  it,
  vi,
  beforeEach,
} from "vitest";

import {
  render,
  screen,
  act,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router-dom";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";

import { env } from "../../../src/config/env";

import { apiClient } from "../../../src/api/client";

import { AuthProvider } from "../../../src/providers/AuthProvider";

import { ThemeProvider } from "../../../src/providers/ThemeProvider";

import { AppRoutes } from "../../../src/routes/AppRoutes";

import {
  getToken,
  saveToken,
} from "../../../src/utils/token-storage";

const BASE_URL = env.VITE_API_URL;

function mockSession(
  role: "customer" | "admin" = "customer"
) {
  server.use(
    http.get(`${BASE_URL}/auth/me`, () =>
      HttpResponse.json({
        success: true,
        data: {
          id: "user-123",
          name:
            role === "admin"
              ? "System Admin"
              : "Test Customer",
          email:
            role === "admin"
              ? "admin@example.com"
              : "customer@example.com",
          role,
        },
      })
    )
  );
}

function renderApplication(
  path = "/events"
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const result = render(
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </MemoryRouter>
  );

  return {
    ...result,
    queryClient,
  };
}

describe("Authentication Lifecycle", () => {
  // Provide a successful default response for
  // the upcoming events API.
  beforeEach(() => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json({
          success: true,
          data: [],
        })
      )
    );
  });

it("should restore a customer session and name on application mount", async () => {
  saveToken("valid-token");

  mockSession();

  renderApplication();

  expect(
    await screen.findByRole("heading", {
      name: "Discover Events",
    })
  ).toBeInTheDocument();

  expect(
    screen.getByText("Test Customer")
  ).toBeInTheDocument();

  expect(getToken()).toBe("valid-token");

  expect(
    screen.getByRole("button", {
      name: "Logout",
    })
  ).toBeInTheDocument();
});

it("should restore an admin session and name on application mount", async () => {
  saveToken("admin-token");

  mockSession("admin");

  renderApplication("/admin");

  expect(
    await screen.findByRole("heading", {
      name: "Admin Dashboard",
    })
  ).toBeInTheDocument();

  expect(
    screen.getByText("System Admin")
  ).toBeInTheDocument();

  expect(getToken()).toBe("admin-token");
});


  it("should reject expired sessions during application startup", async () => {
    saveToken("expired-token");

    server.use(
      http.get(`${BASE_URL}/auth/me`, () =>
        HttpResponse.json(
          { success: false },
          { status: 401 }
        )
      )
    );

    renderApplication();

    expect(
      await screen.findByRole("heading", {
        name: "Welcome back",
      })
    ).toBeInTheDocument();

    expect(getToken()).toBeNull();
  });

  it("should remove the token and clear private cache on logout", async () => {
    const user = userEvent.setup();

    saveToken("valid-token");

    mockSession();

    const { queryClient } = renderApplication();

    await screen.findByRole("heading", {
      name: "Discover Events",
    });

    queryClient.setQueryData(
      ["my-bookings"],
      [{ id: "private-booking" }]
    );

    await user.click(
      screen.getByRole("button", {
        name: "Logout",
      })
    );

    expect(
      await screen.findByRole("heading", {
        name: "Welcome back",
      })
    ).toBeInTheDocument();

    expect(getToken()).toBeNull();

    expect(
      queryClient.getQueryData(["my-bookings"])
    ).toBeUndefined();
  });

  it("should automatically sign out after a protected API returns 401", async () => {
    saveToken("valid-token");

    mockSession();

    renderApplication();

    await screen.findByRole("heading", {
      name: "Discover Events",
    });

    // Wait for the initial events request to finish
    // before overriding the API response.
    await screen.findByRole("heading", {
      name: "No upcoming events",
    });

    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json(
          { success: false },
          { status: 401 }
        )
      )
    );

    await act(async () => {
      await expect(
        apiClient.get("/events")
      ).rejects.toMatchObject({
        response: { status: 401 },
      });
    });

    expect(
      await screen.findByRole("heading", {
        name: "Welcome back",
      })
    ).toBeInTheDocument();

    expect(getToken()).toBeNull();
  });

  it("should not sign out after a protected API returns 403", async () => {
    saveToken("valid-token");

    mockSession();

    renderApplication();

    await screen.findByRole("heading", {
      name: "Discover Events",
    });

    // Wait for the initial events request to finish.
    await screen.findByRole("heading", {
      name: "No upcoming events",
    });

    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json(
          { success: false },
          { status: 403 }
        )
      )
    );

    await act(async () => {
      await expect(
        apiClient.get("/events")
      ).rejects.toMatchObject({
        response: { status: 403 },
      });
    });

    expect(getToken()).toBe("valid-token");

    expect(
      screen.getByRole("heading", {
        name: "Discover Events",
      })
    ).toBeInTheDocument();
  });

  it("should recover from a temporary session verification failure", async () => {
    const user = userEvent.setup();

    saveToken("valid-token");

    server.use(
      http.get(`${BASE_URL}/auth/me`, () =>
        HttpResponse.json(
          { success: false },
          { status: 503 }
        )
      )
    );

    renderApplication();

    expect(
      await screen.findByRole("heading", {
        name: "Unable to verify your session",
      })
    ).toBeInTheDocument();

    expect(getToken()).toBe("valid-token");

    mockSession();

    await user.click(
      screen.getByRole("button", {
        name: "Try Again",
      })
    );

    expect(
      await screen.findByRole("heading", {
        name: "Discover Events",
      })
    ).toBeInTheDocument();
  });

  it("should not restore an old session after failed logout", async () => {
    const user = userEvent.setup();

    saveToken("valid-token");

    mockSession();

    renderApplication();

    await screen.findByRole("heading", {
      name: "Discover Events",
    });

    const removeSpy = vi.spyOn(
      Storage.prototype,
      "removeItem"
    ).mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    try {
      await user.click(
        screen.getByRole("button", {
          name: "Logout",
        })
      );

      expect(
        await screen.findByRole("heading", {
          name: "Unable to verify your session",
        })
      ).toBeInTheDocument();

      await user.click(
        screen.getByRole("button", {
          name: "Try Again",
        })
      );

      expect(getToken()).toBeNull();

      expect(
        screen.queryByRole("heading", {
          name: "Discover Events",
        })
      ).not.toBeInTheDocument();
    } finally {
      removeSpy.mockRestore();
    }

    await user.click(
      screen.getByRole("button", {
        name: "Sign Out",
      })
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: "Welcome back",
        })
      ).toBeInTheDocument();
    });

    expect(getToken()).toBeNull();
  });
});