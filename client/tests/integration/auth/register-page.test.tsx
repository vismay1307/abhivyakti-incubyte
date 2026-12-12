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
  useLocation,
} from "react-router-dom";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";

import { env } from "../../../src/config/env";

import { RegisterPage } from "../../../src/pages/auth/RegisterPage";

import { getToken } from "../../../src/utils/token-storage";

const BASE_URL = env.VITE_API_URL;

function LoginDestination() {
  const location = useLocation();

  return (
    <>
      <h1>Login</h1>
      <p>{location.state?.message}</p>
    </>
  );
}

function renderRegisterPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route
            path="/register"
            element={<RegisterPage />}
          />

          <Route
            path="/login"
            element={<LoginDestination />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

async function fillForm(
  user: ReturnType<typeof userEvent.setup>,
  confirmPassword = "Password123"
) {
  await user.type(
    screen.getByLabelText(/^full name$/i),
    "Test User"
  );

  await user.type(
    screen.getByLabelText(/^email address$/i),
    "test@example.com"
  );

  await user.type(
    screen.getByLabelText(/^password$/i),
    "Password123"
  );

  await user.type(
    screen.getByLabelText(/^confirm password$/i),
    confirmPassword
  );
}

function submitButton() {
  return screen.getByRole("button", {
    name: "Create Account",
  });
}

describe("Registration Page", () => {
  it("should render all registration fields", () => {
    renderRegisterPage();

    expect(
      screen.getByLabelText(/^full name$/i)
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText(/^email address$/i)
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText(/^password$/i)
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText(/^confirm password$/i)
    ).toBeInTheDocument();

    expect(submitButton()).toBeInTheDocument();
  });

  it("should display validation errors for empty fields", async () => {
    const user = userEvent.setup();

    renderRegisterPage();

    await user.click(submitButton());

    expect(
      await screen.findByText(
        "Name must contain at least 2 characters"
      )
    ).toBeInTheDocument();

    expect(
      screen.getByText("Email is required")
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "Password must contain at least 8 characters"
      )
    ).toBeInTheDocument();
  });

  it("should reject mismatched passwords without calling the API", async () => {
    const user = userEvent.setup();

    const registerRequest = vi.fn();

    server.use(
      http.post(`${BASE_URL}/auth/register`, () => {
        registerRequest();

        return HttpResponse.json({});
      })
    );

    renderRegisterPage();

    await fillForm(user, "DifferentPassword");

    await user.click(submitButton());

    expect(
      await screen.findByText("Passwords do not match")
    ).toBeInTheDocument();

    expect(registerRequest).not.toHaveBeenCalled();
  });

  it("should toggle password visibility", async () => {
    const user = userEvent.setup();

    renderRegisterPage();

    const passwordInput =
      screen.getByLabelText(/^password$/i);

    expect(passwordInput).toHaveAttribute(
      "type",
      "password"
    );

    await user.click(
  screen.getByRole("button", {
    name: "Show password",
  })
);

    expect(passwordInput).toHaveAttribute(
      "type",
      "text"
    );

    await user.click(
  screen.getByRole("button", {
    name: "Hide password",
  })
);

    expect(passwordInput).toHaveAttribute(
      "type",
      "password"
    );
  });

  it("should register successfully and redirect to login", async () => {
    const user = userEvent.setup();

    const registerRequest = vi.fn();

    server.use(
        http.post(
        `${BASE_URL}/auth/register`,
        async ({ request }) => {
          registerRequest(await request.json());

          return HttpResponse.json(
            {
              success: true,
              message: "Verification code sent",
              data: { challengeId: "registration-challenge", email: "test@example.com" },
            },
            { status: 201 }
          );
        }
      ),
      http.post(`${BASE_URL}/auth/register/verify`, () => HttpResponse.json({ success: true, data: { verified: true } }))
    );

    renderRegisterPage();

    await fillForm(user);

    await user.click(submitButton());

    expect(await screen.findByRole("heading", { name: "Verify your email" })).toBeInTheDocument();
    const digits = screen.getAllByRole("textbox", { name: /verification code digit/i });
    for (const [index, digit] of "012345".split("").entries()) await user.type(digits[index]!, digit);
    await user.click(screen.getByRole("button", { name: "Verify code" }));
    expect(await screen.findByRole("heading", { name: "Login" })).toBeInTheDocument();

    expect(registerRequest).toHaveBeenCalledWith({
      name: "Test User",
      email: "test@example.com",
      password: "Password123",
    });

    expect(
      screen.getByText(
        "Email verified. Please sign in."
      )
    ).toBeInTheDocument();

    expect(getToken()).toBeNull();
  });

  it("should display duplicate email errors", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(`${BASE_URL}/auth/register`, () =>
        HttpResponse.json(
          {
            success: false,
            error: {
              code: "EMAIL_ALREADY_EXISTS",
              message: "Email already registered",
            },
          },
          { status: 409 }
        )
      )
    );

    renderRegisterPage();

    await fillForm(user);

    await user.click(submitButton());

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Email already registered");

    expect(
      screen.getByLabelText(/^email address$/i)
    ).toHaveValue("test@example.com");
  });

  it("should display a safe error after a network failure", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(`${BASE_URL}/auth/register`, () =>
        HttpResponse.error()
      )
    );

    renderRegisterPage();

    await fillForm(user);

    await user.click(submitButton());

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to connect to the server"
    );
  });

  it("should prevent repeated submission while registration is pending", async () => {
    const user = userEvent.setup();

    let releaseRequest!: () => void;

    const pendingRequest = new Promise<void>(
      (resolve) => {
        releaseRequest = resolve;
      }
    );

    const registerRequest = vi.fn();

    server.use(
      http.post(`${BASE_URL}/auth/register`, async () => {
        registerRequest();

        await pendingRequest;

        return HttpResponse.json(
          {
            success: true,
            data: { challengeId: "registration-challenge", email: "test@example.com" },
          },
          { status: 201 }
        );
      })
    );

    renderRegisterPage();

    await fillForm(user);

    await user.click(submitButton());

    try {
      const pendingButton =
        await screen.findByRole("button", {
          name: "Creating Account...",
        });

      expect(pendingButton).toBeDisabled();

      await user.click(pendingButton);

      await waitFor(() => {
        expect(registerRequest).toHaveBeenCalledTimes(1);
      });
    } finally {
      releaseRequest();
    }

    expect(
      await screen.findByRole("heading", {
        name: "Verify your email",
      })
    ).toBeInTheDocument();
  });

  it("should provide a link to the login page", () => {
    renderRegisterPage();

    expect(
      screen.getByRole("link", {
        name: "Sign in",
      })
    ).toHaveAttribute("href", "/login");
  });
});
