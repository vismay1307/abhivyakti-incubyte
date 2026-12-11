import { describe, it, expect } from "vitest";
import { validateEnv } from "../../src/config/env.js";

describe("Environment Validation", () => {
  it("should reject an invalid NODE_ENV", () => {
    expect(() =>
      validateEnv({ NODE_ENV: "invalid" })
    ).toThrow(/NODE_ENV/);
  });
});