import { describe, it, expect } from "vitest";

describe("Smoke Test", () => {
  it("should verify that Vitest is working", () => {
    expect(1 + 1).toBe(2);
  });

  it("should verify that NODE_ENV is set to test", () => {
    expect(process.env.NODE_ENV).toBe("test");
  });
});