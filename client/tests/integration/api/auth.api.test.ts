import { describe, expect, it } from "vitest";

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";

import {
  registerUser,
  loginUser,
  getCurrentUser,
  requestPasswordReset,
} from "../../../src/api/auth.api";

import { env } from "../../../src/config/env";

const BASE_URL = env.VITE_API_URL;

const mockUser = {
  id: "user-123",
  name: "Test User",
  email: "test@example.com",
  role: "customer" as const,
};

const registerInput = {
  name: "Test User",
  email: "test@example.com",
  password: "Password123",
};

const loginInput = {
  email: "test@example.com",
  password: "Password123",
};

describe("Authentication API", () => {
  it("should register a user successfully", async () => {
    server.use(
      http.post(
        `${BASE_URL}/auth/register`,
        async ({ request }) => {
          expect(await request.json()).toEqual(
            registerInput
          );

          return HttpResponse.json(
            {
              success: true,
              message: "Verification code sent",
              data: { challengeId: "register-challenge", email: registerInput.email },
            },
            { status: 201 }
          );
        }
      )
    );

    const result = await registerUser(registerInput);

    expect(result).toEqual({ challengeId: "register-challenge", email: registerInput.email });
  });

  it("should not send confirmPassword or role during registration", async () => {
    const input = {
      ...registerInput,
      confirmPassword: "Password123",
      role: "admin",
    };

    server.use(
      http.post(
        `${BASE_URL}/auth/register`,
        async ({ request }) => {
          expect(await request.json()).toEqual(
            registerInput
          );

          return HttpResponse.json(
            {
              success: true,
              message: "Verification code sent",
              data: { challengeId: "register-challenge", email: registerInput.email },
            },
            { status: 201 }
          );
        }
      )
    );

    await registerUser(input);
  });

  it("should propagate duplicate email errors", async () => {
    server.use(
      http.post(
        `${BASE_URL}/auth/register`,
        () =>
          HttpResponse.json(
            {
              success: false,
              error: {
                code: "EMAIL_ALREADY_EXISTS",
                message: "Email already exists",
              },
            },
            { status: 409 }
          )
      )
    );

    await expect(
      registerUser(registerInput)
    ).rejects.toMatchObject({
      response: {
        status: 409,
      },
    });
  });

  it("starts login by returning a challenge without a JWT", async () => {
    server.use(
      http.post(
        `${BASE_URL}/auth/login`,
        async ({ request }) => {
          expect(await request.json()).toEqual(
            loginInput
          );

          return HttpResponse.json({
            success: true,
            message: "Verification code sent",
            data: { challengeId: "login-challenge", email: loginInput.email, purpose: "login" },
          });
        }
      )
    );

    const result = await loginUser(loginInput);

    expect(result).toEqual({
      challengeId: "login-challenge",
      email: loginInput.email,
      purpose: "login",
    });
  });

  it("should propagate invalid credentials errors", async () => {
    server.use(
      http.post(
        `${BASE_URL}/auth/login`,
        () =>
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

    await expect(
      loginUser(loginInput)
    ).rejects.toMatchObject({
      response: {
        status: 401,
      },
    });
  });

  it("should retrieve the current authenticated identity", async () => {
    server.use(
      http.get(
        `${BASE_URL}/auth/me`,
        ({ request }) => {
          expect(
            request.headers.get("Authorization")
          ).toBe("Bearer mock-jwt-token");

          return HttpResponse.json({
            success: true,
            data: {
              userId: mockUser.id,
              role: mockUser.role,
            },
          });
        }
      )
    );

    const result = await getCurrentUser(
      "mock-jwt-token"
    );

    expect(result).toEqual({
      userId: mockUser.id,
      role: "customer",
    });
  });

  it("should propagate expired token errors", async () => {
    server.use(
      http.get(
        `${BASE_URL}/auth/me`,
        () =>
          HttpResponse.json(
            {
              success: false,
              error: {
                code: "UNAUTHORIZED",
                message: "Invalid or expired token",
              },
            },
            { status: 401 }
          )
      )
    );

    await expect(
      getCurrentUser("expired-token")
    ).rejects.toMatchObject({
      response: {
        status: 401,
      },
    });
  });

  it("should propagate network failures", async () => {
    server.use(
      http.post(
        `${BASE_URL}/auth/login`,
        () => HttpResponse.error()
      )
    );

    await expect(
      loginUser(loginInput)
    ).rejects.toMatchObject({
      code: "ERR_NETWORK",
    });
  });

  it("should request a password reset with the supplied email", async () => {
    const input = { email: "customer@example.com" };
    server.use(
      http.post(
        `${BASE_URL}/auth/forgot-password`,
        async ({ request }) => {
          expect(await request.json()).toEqual(input);
          return HttpResponse.json({
            success: true,
            message: "If an account exists, a verification code has been sent.",
            data: { challengeId: "reset-challenge" },
          });
        }
      )
    );

    await expect(requestPasswordReset(input)).resolves.toEqual({ challengeId: "reset-challenge" });
  });
});
