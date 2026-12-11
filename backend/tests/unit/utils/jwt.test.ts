import { describe, it, expect } from "vitest";
import jwt from "jsonwebtoken";

import {
  generateToken,
  verifyToken,
} from "../../../src/utils/jwt.js";

const secret = "test-secret-for-jwt-unit-testing";

const payload = {
  userId: "user-123",
  role: "customer" as const,
};

describe("JWT utility", () => {
  it("should generate a JWT token", () => {
    const token = generateToken(payload, secret, "1h");

    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  it("should include user ID and role", () => {
    const token = generateToken(payload, secret, "1h");

    const decoded = jwt.verify(token, secret);

    expect(decoded).toMatchObject(payload);
  });

  it("should apply the configured expiration", () => {
    const token = generateToken(payload, secret, "1h");

    const decoded = jwt.verify(
      token,
      secret
    ) as jwt.JwtPayload;

    expect(decoded.exp! - decoded.iat!).toBe(3600);
  });

  it("should verify a valid token", () => {
    const token = generateToken(payload, secret, "1h");

    expect(verifyToken(token, secret)).toEqual(payload);
  });

  it("should support admin role", () => {
    const admin = {
      userId: "admin-123",
      role: "admin" as const,
    };

    const token = generateToken(admin, secret, "1h");

    expect(verifyToken(token, secret)).toEqual(admin);
  });

  it("should reject malformed tokens", () => {
    expect(() =>
      verifyToken("invalid-token", secret)
    ).toThrow();
  });

  it("should reject tokens signed with another secret", () => {
    const token = generateToken(payload, secret, "1h");

    expect(() =>
      verifyToken(token, "wrong-secret")
    ).toThrow();
  });

  it("should reject expired tokens", () => {
    const token = jwt.sign(payload, secret, {
      expiresIn: -1,
    });

    expect(() => verifyToken(token, secret)).toThrow();
  });

  it("should reject tampered tokens", () => {
    const token = generateToken(payload, secret, "1h");

    const [header, , signature] = token.split(".");

    const modifiedPayload = Buffer.from(
      JSON.stringify({
        userId: "user-123",
        role: "admin",
      })
    ).toString("base64url");

    const tamperedToken =
      `${header}.${modifiedPayload}.${signature}`;

    expect(() =>
      verifyToken(tamperedToken, secret)
    ).toThrow();
  });

  it("should reject unsupported roles", () => {
    const token = jwt.sign(
      { userId: "user-123", role: "superadmin" },
      secret,
      { expiresIn: "1h" }
    );

    expect(() => verifyToken(token, secret)).toThrow();
  });

  it("should reject tokens without user ID", () => {
    const token = jwt.sign(
      { role: "customer" },
      secret,
      { expiresIn: "1h" }
    );

    expect(() => verifyToken(token, secret)).toThrow();
  });

  it("should reject tokens without expiration", () => {
    const token = jwt.sign(payload, secret);

    expect(() => verifyToken(token, secret)).toThrow();
  });

  it("should reject unsupported signing algorithms", () => {
    const token = jwt.sign(payload, secret, {
      algorithm: "HS384",
      expiresIn: "1h",
    });

    expect(() => verifyToken(token, secret)).toThrow();
  });
});