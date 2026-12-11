import {
  describe,
  it,
  expect,
  beforeEach,
  vi,
} from "vitest";

import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { authenticate } from "../../../src/middleware/auth.middlewares.js";

import { verifyToken } from "../../../src/utils/jwt.js";

vi.mock("../../../src/utils/jwt.js", () => ({
  verifyToken: vi.fn(),
}));

describe("Authentication Middleware", () => {
  let req: Request;
  let res: Response;
  let next: NextFunction;

  const payload = {
    userId: "user-123",
    role: "customer" as const,
  };

  beforeEach(() => {
    vi.resetAllMocks();

    req = {
      headers: {},
    } as Request;

    res = {} as Response;

    next = vi.fn();

    vi.mocked(verifyToken).mockReturnValue(payload);
  });

  it("should reject missing authorization header", () => {
    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 401,
        code: "UNAUTHORIZED",
      })
    );
  });

  it.each([
    "",
    "Basic abc123",
    "Bearer",
    "Bearer ",
    "invalid-token",
    "Bearer token extra",
  ])("should reject malformed header: %s", (header) => {
    req.headers.authorization = header;

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 401,
        code: "UNAUTHORIZED",
      })
    );

    expect(verifyToken).not.toHaveBeenCalled();
  });

  it("should verify the bearer token", () => {
    req.headers.authorization = "Bearer valid-token";

    authenticate(req, res, next);

    expect(verifyToken).toHaveBeenCalledWith(
      "valid-token"
    );
  });

  it("should attach authenticated user to request", () => {
    req.headers.authorization = "Bearer valid-token";

    authenticate(req, res, next);

    expect(req.user).toEqual(payload);
  });

  it("should call next without error for valid token", () => {
    req.headers.authorization = "Bearer valid-token";

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("should reject invalid tokens", () => {
    req.headers.authorization = "Bearer invalid-token";

    vi.mocked(verifyToken).mockImplementation(() => {
      throw new Error("Invalid token");
    });

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 401,
        code: "UNAUTHORIZED",
      })
    );

    expect(req.user).toBeUndefined();
  });

  it("should reject expired tokens", () => {
    req.headers.authorization = "Bearer expired-token";

    vi.mocked(verifyToken).mockImplementation(() => {
      throw new Error("Token expired");
    });

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 401,
        code: "UNAUTHORIZED",
      })
    );
  });

  it("should support authenticated admin users", () => {
    req.headers.authorization = "Bearer admin-token";

    vi.mocked(verifyToken).mockReturnValue({
      userId: "admin-123",
      role: "admin",
    });

    authenticate(req, res, next);

    expect(req.user).toEqual({
      userId: "admin-123",
      role: "admin",
    });

    expect(next).toHaveBeenCalledWith();
  });

  it("should accept case-insensitive bearer scheme", () => {
    req.headers.authorization = "bearer valid-token";

    authenticate(req, res, next);

    expect(verifyToken).toHaveBeenCalledWith(
      "valid-token"
    );

    expect(next).toHaveBeenCalledWith();
  });
});