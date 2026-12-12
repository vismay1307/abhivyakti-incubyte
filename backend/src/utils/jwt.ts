import jwt, { type SignOptions } from "jsonwebtoken";
import { z } from "zod";

import { env } from "../config/index.js";

export type TokenPayload = {
  userId: string;
  role: "customer" | "admin";
};

export type SessionTokenPayload = TokenPayload & {
  sessionVersion: number;
};

type TokenSigningPayload = TokenPayload & {
  sessionVersion?: number;
};

const tokenPayloadSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["customer", "admin"]),
  sessionVersion: z.number().int().nonnegative().optional(),
  exp: z.number().int().positive(),
});

// Generate a signed JWT
export const generateToken = (
  payload: TokenSigningPayload,
  secret: string = env.JWT_SECRET,
  expiresIn: NonNullable<SignOptions["expiresIn"]> =
    env.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>
): string => {
  return jwt.sign(payload, secret, {
    algorithm: "HS256",
    expiresIn,
  });
};

// Verify JWT signature, expiration and claims
export const verifyToken = (
  token: string,
  secret: string = env.JWT_SECRET
): TokenPayload => {
  const decoded = jwt.verify(token, secret, {
    algorithms: ["HS256"],
  });

  const payload = tokenPayloadSchema.parse(decoded);

  return {
    userId: payload.userId,
    role: payload.role,
  };
};

export const verifySessionToken = (
  token: string,
  secret: string = env.JWT_SECRET
): SessionTokenPayload => {
  const decoded = jwt.verify(token, secret, {
    algorithms: ["HS256"],
  });
  const payload = tokenPayloadSchema.parse(decoded);

  return {
    userId: payload.userId,
    role: payload.role,
    sessionVersion: payload.sessionVersion ?? 0,
  };
};
