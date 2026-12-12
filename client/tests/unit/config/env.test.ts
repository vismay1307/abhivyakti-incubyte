import { describe, expect, it } from "vitest";

import { validateEnv } from "../../../src/config/env";

describe("Frontend Environment Configuration", () => {
  it("should accept a valid HTTP API URL", () => {
    const result = validateEnv({
      VITE_API_URL: "http://localhost:5000/api",
    });

    expect(result.VITE_API_URL).toBe(
      "http://localhost:5000/api"
    );
  });

  it("should accept a valid HTTPS API URL", () => {
    const result = validateEnv({
      VITE_API_URL: "https://api.example.com/api",
    });

    expect(result.VITE_API_URL).toBe(
      "https://api.example.com/api"
    );
  });

  it("should reject a missing API URL", () => {
    expect(() => validateEnv({})).toThrow();
  });

  it("should reject an empty API URL", () => {
    expect(() =>
      validateEnv({
        VITE_API_URL: "",
      })
    ).toThrow();
  });

  it("should reject an invalid API URL", () => {
    expect(() =>
      validateEnv({
        VITE_API_URL: "invalid-url",
      })
    ).toThrow();
  });

  it("should reject unsupported URL protocols", () => {
    expect(() =>
      validateEnv({
        VITE_API_URL: "ftp://example.com/api",
      })
    ).toThrow();
  });

  it("should remove trailing slashes", () => {
    const result = validateEnv({
      VITE_API_URL: "http://localhost:5000/api///",
    });

    expect(result.VITE_API_URL).toBe(
      "http://localhost:5000/api"
    );
  });

  it("should trim unnecessary whitespace", () => {
    const result = validateEnv({
      VITE_API_URL: "  http://localhost:5000/api  ",
    });

    expect(result.VITE_API_URL).toBe(
      "http://localhost:5000/api"
    );
  });
});