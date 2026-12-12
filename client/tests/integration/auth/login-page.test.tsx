import { describe, expect, it, vi } from "vitest";

import {
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Routes,
  Route,
} from "react-router-dom";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";

import { env } from "../../../src/config/env";

import { AuthProvider } from "../../../src/providers/AuthProvider";

import { GuestRoute } from "../../../src/routes/GuestRoute";

import { ProtectedRoute } from "../../../src/routes/ProtectedRoute";

import { AdminRoute } from "../../../src/routes/AdminRoute";

import { LoginPage } from "../../../src/pages/auth/LoginPage";

import { getToken } from "../../../src/utils/token-storage";

import type { UserRole } from "../../../src/types/auth.types";

const BASE_URL = env.VITE_API_URL;

function renderLoginPage(
  path = "/login",
  state?: unknown
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter
          initialEntries={[
            { pathname: path, state },
          ]}
        >
          <Routes>
            <Route element={<GuestRoute />}>
              <Route
                path="/login"
                element={<LoginPage />}
              />

              <Route
                path="/register"
                element={<h1>Register</h1>}
              />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route
                path="/events"
                element={<h1>Events</h1>}
              />

              <Route
                path="/my-bookings"
                element={<h1>My Bookings</h1>}
              />
            </Route>

            <Route element={<AdminRoute />}>
              <Route
                path="/admin"
                element={<h1>Admin Dashboard</h1>}
              />
            </Route>

            <Route
              path="/forbidden"
              element={<h1>Access Denied</h1>}
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function mockSuccessfulLogin(
  role: UserRole = "customer"
) {
  const loginRequest = vi.fn();

  server.use(
    http.post(
      `${BASE_URL}/auth/login`,
      async ({ request }) => {
        loginRequest(await request.json());

        return HttpResponse.json({
          success: true,
          message: "Verification code sent",
          data: { challengeId: "login-challenge", email: "test@example.com", purpose: "login" },
        });
      }
    ),
    http.post(`${BASE_URL}/auth/login/verify`, () => HttpResponse.json({ success: true, data: { token: "mock-jwt-token", user: { id: "user-123", name: "Test User", email: "test@example.com", role } } }))
  );

  return loginRequest;
}

async function verifyLoginCode(user: ReturnType<typeof userEvent.setup>) {
  const digits = await screen.findAllByRole("textbox", { name: /verification code digit/i });
  for (const [index, digit] of "123456".split("").entries()) await user.type(digits[index]!, digit);
  await user.click(screen.getByRole("button", { name: "Verify code" }));
}

async function fillLoginForm(
  user: ReturnType<typeof userEvent.setup>
) {
  await user.type(
    screen.getByLabelText(/^email address$/i),
    "test@example.com"
  );

  await user.type(
    screen.getByLabelText(/^password$/i),
    "Password123"
  );
}

function submitButton() {
  return screen.getByRole("button", {
    name: "Sign In",
  });
}

describe("Login Page", () => {
  it("should render the login form", () => {
    renderLoginPage();

    expect(
      screen.getByLabelText(/^email address$/i)
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText(/^password$/i)
    ).toBeInTheDocument();

    expect(submitButton()).toBeInTheDocument();
  });

  it("should validate empty fields", async () => {
    const user = userEvent.setup();

    renderLoginPage();

    await user.click(submitButton());

    expect(
      await screen.findByText("Email is required")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Password is required")
    ).toBeInTheDocument();
  });

  it("should reject invalid email addresses", async () => {
    const user = userEvent.setup();

    renderLoginPage();

    await user.type(
      screen.getByLabelText(/^email address$/i),
      "invalid-email"
    );

    await user.type(
      screen.getByLabelText(/^password$/i),
      "Password123"
    );

    await user.click(submitButton());

    expect(
      await screen.findByText(
        "Enter a valid email address"
      )
    ).toBeInTheDocument();
  });

  it("should authenticate customers and redirect to events", async () => {
    const user = userEvent.setup();

    const loginRequest = mockSuccessfulLogin();

    renderLoginPage();

    await fillLoginForm(user);

    await user.click(submitButton());
    await verifyLoginCode(user);

    expect(
      await screen.findByRole("heading", {
        name: "Events",
      })
    ).toBeInTheDocument();

    expect(loginRequest).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "Password123",
    });

    expect(getToken()).toBe("mock-jwt-token");
  });

  it("should redirect admins to the admin dashboard", async () => {
    const user = userEvent.setup();

    mockSuccessfulLogin("admin");

    renderLoginPage();

    await fillLoginForm(user);

    await user.click(submitButton());
    await verifyLoginCode(user);

    expect(
      await screen.findByRole("heading", {
        name: "Admin Dashboard",
      })
    ).toBeInTheDocument();
  });

  it("should restore the originally requested protected route", async () => {
    const user = userEvent.setup();

    mockSuccessfulLogin();

    renderLoginPage("/my-bookings");

    await fillLoginForm(user);

    await user.click(submitButton());
    await verifyLoginCode(user);

    expect(
      await screen.findByRole("heading", {
        name: "My Bookings",
      })
    ).toBeInTheDocument();
  });

  it("should not redirect customers to an admin route", async () => {
    const user = userEvent.setup();

    mockSuccessfulLogin();

    renderLoginPage("/admin");

    await fillLoginForm(user);

    await user.click(submitButton());
    await verifyLoginCode(user);

    expect(
      await screen.findByRole("heading", {
        name: "Events",
      })
    ).toBeInTheDocument();
  });

  it.each([
    "https://malicious.example.com",
    "//malicious.example.com",
    "/login",
    "/register",
  ])(
    "should reject an unsafe return destination: %s",
    async (pathname) => {
      const user = userEvent.setup();

      mockSuccessfulLogin();

      renderLoginPage("/login", {
        from: { pathname },
      });

      await fillLoginForm(user);

      await user.click(submitButton());
      await verifyLoginCode(user);

      expect(
        await screen.findByRole("heading", {
          name: "Events",
        })
      ).toBeInTheDocument();
    }
  );

  it("should display invalid credentials without storing a token", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(`${BASE_URL}/auth/login`, () =>
        HttpResponse.json(
          {
            success: false,
            error: {
              code: "INVALID_CREDENTIALS",
              message: "Invalid email or password",
            },
          },
          { status: 401 }
        )
      )
    );

    renderLoginPage();

    await fillLoginForm(user);

    await user.click(submitButton());

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Invalid email or password");

    expect(getToken()).toBeNull();
  });

  it("should display network errors", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(`${BASE_URL}/auth/login`, () =>
        HttpResponse.error()
      )
    );

    renderLoginPage();

    await fillLoginForm(user);

    await user.click(submitButton());

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to connect to the server"
    );
  });

  it("should disable submission while login is pending", async () => {
    const user = userEvent.setup();

    let releaseRequest!: () => void;

    const pendingRequest = new Promise<void>(
      (resolve) => {
        releaseRequest = resolve;
      }
    );

    const loginRequest = vi.fn();

    server.use(
      http.post(`${BASE_URL}/auth/login`, async () => {
        loginRequest();

        await pendingRequest;

        return HttpResponse.json({ success: true, data: { challengeId: "login-challenge", email: "test@example.com", purpose: "login" } });
      }),
      http.post(`${BASE_URL}/auth/login/verify`, () => HttpResponse.json({ success: true, data: { token: "mock-token", user: { id: "user-123", name: "Test User", email: "test@example.com", role: "customer" } } }))
    );

    renderLoginPage();

    await fillLoginForm(user);

    await user.click(submitButton());

    try {
      const pendingButton =
        await screen.findByRole("button", {
          name: "Signing In...",
        });

      expect(pendingButton).toBeDisabled();

      await user.click(pendingButton);

      await waitFor(() => {
        expect(loginRequest).toHaveBeenCalledTimes(1);
      });
    } finally {
      releaseRequest();
    }

    await verifyLoginCode(user);

    expect(
      await screen.findByRole("heading", {
        name: "Events",
      })
    ).toBeInTheDocument();
  });

  it("should display the registration success message", () => {
    renderLoginPage("/login", {
      message:
        "Account created successfully. Please sign in.",
    });

    expect(
      screen.getByText(
        "Account created successfully. Please sign in."
      )
    ).toBeInTheDocument();
  });

  it("should provide a link to registration", () => {
    renderLoginPage();

    expect(
      screen.getByRole("link", {
        name: "Create an account",
      })
    ).toHaveAttribute("href", "/register");
  });

  it("should toggle password visibility", async () => {
    const user = userEvent.setup();

    renderLoginPage();

    await user.click(
      screen.getByRole("button", {
        name: "Show password",
      })
    );

    expect(
      screen.getByLabelText(/^password$/i)
    ).toHaveAttribute("type", "text");
  });
});
