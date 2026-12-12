import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { server } from "../../mocks/server";
import { env } from "../../../src/config/env";
import { ForgotPasswordPage } from "../../../src/pages/auth/ForgotPasswordPage";
import { getToken } from "../../../src/utils/token-storage";

const BASE_URL = env.VITE_API_URL;

function renderRecoveryPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}><MemoryRouter initialEntries={["/forgot-password"]}><Routes>
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/login" element={<h1>Sign in</h1>} />
  </Routes></MemoryRouter></QueryClientProvider>);
}

describe("OTP password recovery", () => {
  it("requests an email OTP, verifies it, resets the password and returns to login without authenticating", async () => {
    const user = userEvent.setup();
    const requests = vi.fn();
    server.use(
      http.post(`${BASE_URL}/auth/forgot-password`, async ({ request }) => {
        requests(await request.json());
        return HttpResponse.json({ success: true, data: { challengeId: "reset-challenge" } });
      }),
      http.post(`${BASE_URL}/auth/password-reset/verify`, async ({ request }) => {
        requests(await request.json());
        return HttpResponse.json({ success: true, data: { resetToken: "memory-only-reset-authorization" } });
      }),
      http.post(`${BASE_URL}/auth/reset-password`, async ({ request }) => {
        requests(await request.json());
        return HttpResponse.json({ success: true });
      })
    );
    renderRecoveryPage();

    await user.type(screen.getByLabelText(/^email address$/i), "person@example.com");
    await user.click(screen.getByRole("button", { name: /send code|send otp/i }));
    expect(await screen.findByLabelText(/verification code digit/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /reset password/i })).not.toBeInTheDocument();

    const digits = screen.getAllByRole("textbox", { name: /verification code digit/i });
    for (const [index, digit] of "123456".split("").entries()) await user.type(digits[index]!, digit);
    await user.click(screen.getByRole("button", { name: /verify code/i }));
    expect(await screen.findByLabelText(/^new password$/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^new password$/i), "NewPassword123");
    await user.type(screen.getByLabelText(/^confirm password$/i), "NewPassword123");
    await user.click(screen.getByRole("button", { name: /reset password/i }));
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(getToken()).toBeNull();
    expect(requests).toHaveBeenNthCalledWith(1, { email: "person@example.com" });
    expect(requests).toHaveBeenNthCalledWith(2, { challengeId: "reset-challenge", otp: "123456" });
    expect(requests).toHaveBeenNthCalledWith(3, { token: "memory-only-reset-authorization", password: "NewPassword123" });
  });

  it("offers a cooldown-aware resend action and reports invalid or expired OTPs safely", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${BASE_URL}/auth/forgot-password`, () => HttpResponse.json({ success: true, data: { challengeId: "reset-challenge" } })),
      http.post(`${BASE_URL}/auth/password-reset/verify`, () => HttpResponse.json({ success: false, error: { code: "INVALID_OTP", message: "The code is invalid or expired." } }, { status: 400 }))
    );
    renderRecoveryPage();
    await user.type(screen.getByLabelText(/^email address$/i), "person@example.com");
    await user.click(screen.getByRole("button", { name: /send code|send otp/i }));
    expect(await screen.findByRole("button", { name: /resend/i })).toBeInTheDocument();
    const digits = screen.getAllByRole("textbox", { name: /verification code digit/i });
    for (const [index, digit] of "999999".split("").entries()) await user.type(digits[index]!, digit);
    await user.click(screen.getByRole("button", { name: /verify code/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The code is invalid or expired.");
  });
});
