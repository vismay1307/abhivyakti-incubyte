import { describe, expect, it } from "vitest";
import { hasPostgresErrorCode } from "../../../src/utils/postgres-error.js";

describe("hasPostgresErrorCode", () => {
  it.each(["23505", "22003"])("matches direct PostgreSQL code %s", (code) => {
    expect(hasPostgresErrorCode({ code }, code)).toBe(true);
  });

  it.each(["23505", "22003"])("matches PostgreSQL code %s wrapped in cause", (code) => {
    expect(hasPostgresErrorCode({ cause: { code } }, code)).toBe(true);
  });

  it("recognizes unique constraint violations", () => {
    expect(hasPostgresErrorCode({ code: "23505" }, "23505")).toBe(true);
  });

  it("recognizes numeric overflow", () => {
    expect(hasPostgresErrorCode({ code: "22003" }, "22003")).toBe(true);
  });

  it.each([
    [null, "23505"],
    [undefined, "23505"],
    ["23505", "23505"],
    [42, "23505"],
    [true, "23505"],
    [{ code: "22003" }, "23505"],
    [{ cause: { code: "23505" } }, "22003"],
    [new Error("unrelated"), "23505"],
    [{ code: 23505 }, "23505"],
    [{ cause: null }, "23505"],
  ])("returns false for non-matching input %j", (error, code) => {
    expect(hasPostgresErrorCode(error, code)).toBe(false);
  });
});
