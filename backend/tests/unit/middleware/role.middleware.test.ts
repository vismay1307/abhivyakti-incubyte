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

import { requireRole } from "../../../src/middleware/role.middleware.js";

describe("Role Authorization Middleware", () => {
  let req: Request;
  let res: Response;
  let next: NextFunction;

  beforeEach(() => {
    req = {} as Request;
    res = {} as Response;
    next = vi.fn();
  });

  it("should reject unauthenticated users", () => {
    requireRole("admin")(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 401,
        code: "UNAUTHORIZED",
      })
    );
  });

  it("should allow admin to access admin routes", () => {
    req.user = {
      userId: "admin-123",
      role: "admin",
    };

    requireRole("admin")(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("should reject customer from admin routes", () => {
    req.user = {
      userId: "customer-123",
      role: "customer",
    };

    requireRole("admin")(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        code: "FORBIDDEN",
      })
    );
  });

  it("should allow customer to access customer routes", () => {
    req.user = {
      userId: "customer-123",
      role: "customer",
    };

    requireRole("customer")(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("should reject admin from customer-only routes", () => {
    req.user = {
      userId: "admin-123",
      role: "admin",
    };

    requireRole("customer")(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        code: "FORBIDDEN",
      })
    );
  });

  it.each(["admin", "customer"] as const)(
    "should allow %s when both roles are permitted",
    (role) => {
      req.user = {
        userId: "user-123",
        role,
      };

      requireRole("admin", "customer")(req, res, next);

      expect(next).toHaveBeenCalledWith();
    }
  );

  it("should deny access when no roles are permitted", () => {
    req.user = {
      userId: "admin-123",
      role: "admin",
    };

    requireRole()(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        code: "FORBIDDEN",
      })
    );
  });
});