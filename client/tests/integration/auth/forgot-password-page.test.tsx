import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";
import { env } from "../../../src/config/env";
import { ForgotPasswordPage } from "../../../src/pages/auth/ForgotPasswordPage";

const BASE_URL = env.VITE_API_URL;
const GENERIC_SUCCESS = "If an account exists for that email, password reset instructions have been sent.";

function renderForgotPasswordPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/forgot-password"]}>
        <Routes>
          <Route path="/login" element={<h1>Login page</h1>} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

function submitButton() {
  return screen.getByRole("button", { name: "Send Reset Link" });
}

describe("Forgot Password Page", () => {
  it("renders an accessible email form and a Back to Login link", () => {
    renderForgotPasswordPage();

    expect(screen.getByRole("heading", { name: /forgot your password/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/^email address$/i)).toHaveAttribute("type", "email");
    expect(submitButton()).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to login/i })).toHaveAttribute("href", "/login");
  });

  it("validates empty and malformed email addresses", async () => {
    const user = userEvent.setup();
    renderForgotPasswordPage();

    await user.click(submitButton());
    expect(await screen.findByText("Email is required")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^email address$/i), "invalid-email");
    await user.click(submitButton());
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
  });

  it("submits a normalized email and displays a generic success message", async () => {
    const user = userEvent.setup();
    const requestBody = vi.fn();
    server.use(
      http.post(`${BASE_URL}/auth/forgot-password`, async ({ request }) => {
        requestBody(await request.json());
        return HttpResponse.json({ success: true, message: GENERIC_SUCCESS });
      })
    );
    renderForgotPasswordPage();

    await user.type(screen.getByLabelText(/^email address$/i), "  CUSTOMER@EXAMPLE.COM  ");
    await user.click(submitButton());

    expect(await screen.findByRole("status")).toHaveTextContent(GENERIC_SUCCESS);
    expect(requestBody).toHaveBeenCalledWith({ email: "customer@example.com" });
  });

  it("shows server errors", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${BASE_URL}/auth/forgot-password`, () =>
        HttpResponse.json(
          { success: false, error: { code: "RATE_LIMITED", message: "Please wait before trying again." } },
          { status: 429 }
        )
      )
    );
    renderForgotPasswordPage();

    await user.type(screen.getByLabelText(/^email address$/i), "customer@example.com");
    await user.click(submitButton());

    expect(await screen.findByRole("alert")).toHaveTextContent("Please wait before trying again.");
  });

  it("shows a network error", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${BASE_URL}/auth/forgot-password`, () => HttpResponse.error())
    );
    renderForgotPasswordPage();

    await user.type(screen.getByLabelText(/^email address$/i), "customer@example.com");
    await user.click(submitButton());

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to connect to the server");
  });

  it("disables duplicate submissions while the request is pending", async () => {
    const user = userEvent.setup();
    let releaseRequest!: () => void;
    const pendingRequest = new Promise<void>((resolve) => {
      releaseRequest = resolve;
    });
    const requestCount = vi.fn();

    server.use(
      http.post(`${BASE_URL}/auth/forgot-password`, async () => {
        requestCount();
        await pendingRequest;
        return HttpResponse.json({ success: true, message: GENERIC_SUCCESS });
      })
    );
    renderForgotPasswordPage();

    await user.type(screen.getByLabelText(/^email address$/i), "customer@example.com");
    await user.click(submitButton());

    try {
      const pendingButton = await screen.findByRole("button", { name: "Sending..." });
      expect(pendingButton).toBeDisabled();
      await user.click(pendingButton);
      await waitFor(() => expect(requestCount).toHaveBeenCalledTimes(1));
    } finally {
      releaseRequest();
    }

    expect(await screen.findByRole("status")).toHaveTextContent(GENERIC_SUCCESS);
    expect(requestCount).toHaveBeenCalledTimes(1);
  });
});
