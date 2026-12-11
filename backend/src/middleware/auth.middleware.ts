import type { RequestHandler } from "express";

import { verifyToken } from "../utils/jwt.js";
import { AppError } from "../errors/app-error.js";

export const authenticate: RequestHandler = (
  req,
  _res,
  next
) => {
  const authorization = req.headers.authorization;

  // Extract bearer token
  const token = authorization?.match(
    /^Bearer\s+(\S+)$/i
  )?.[1];

  if (!token) {
    next(
      new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required"
      )
    );

    return;
  }

  try {
    // Verify signature, expiration and claims
    req.user = verifyToken(token);
  } catch {
    next(
      new AppError(
        401,
        "UNAUTHORIZED",
        "Invalid or expired token"
      )
    );

    return;
  }

  next();
};