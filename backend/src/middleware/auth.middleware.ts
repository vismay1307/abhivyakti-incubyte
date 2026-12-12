import type { RequestHandler } from "express";

import { verifySessionToken, verifyToken } from "../utils/jwt.js";
import { AppError } from "../errors/app-error.js";
import type { UserRepository } from "../repositories/user.repository.js";

const unauthorizedError = () =>
  new AppError(401, "UNAUTHORIZED", "Invalid or expired token");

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

export const createAuthenticate = (
  userRepository: Pick<UserRepository, "findById">
): RequestHandler => async (req, _res, next) => {
  const authorization = req.headers.authorization;
  const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];

  if (!token) {
    next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    return;
  }

  let payload;
  try {
    payload = verifySessionToken(token);
  } catch {
    next(unauthorizedError());
    return;
  }

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.userId);
    const user = isUuid ? await userRepository.findById(payload.userId) : null;

    // Preserve pre-version JWT compatibility for synthetic legacy identities.
    if (
      (user && (
        user.token_version !== payload.sessionVersion ||
        user.role !== payload.role
      )) ||
      (!user && payload.sessionVersion !== 0)
    ) {
      next(unauthorizedError());
      return;
    }

    req.user = {
      userId: payload.userId,
      role: payload.role,
    };
    next();
  } catch (error: unknown) {
    next(error);
  }
};
