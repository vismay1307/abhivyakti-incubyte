import type { RequestHandler } from "express";

import type { TokenPayload } from "../utils/jwt.js";

import { AppError } from "../errors/app-error.js";

type Role = TokenPayload["role"];

export const requireRole = (
  ...allowedRoles: Role[]
): RequestHandler => {
  return (req, _res, next) => {
    // Check whether user is authenticated
    if (!req.user) {
      next(
        new AppError(
          401,
          "UNAUTHORIZED",
          "Authentication required"
        )
      );

      return;
    }

    // Check whether user's role is permitted
    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          "FORBIDDEN",
          "Insufficient permissions"
        )
      );

      return;
    }

    next();
  };
};