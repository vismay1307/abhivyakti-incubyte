import { describe, expect, it } from "vitest";

import {
  registerSchema,
  loginSchema,
} from "../../../src/schemas/auth.schema";

describe("registerSchema", () => {
  const validInput = {
    name: "Test User",
    email: "test@example.com",
    password: "Password123",
    confirmPassword: "Password123",
  };

  it("should accept valid registration data", () => {
    expect(
      registerSchema.safeParse(validInput).success
    ).toBe(true);
  });

  it.each(["", " ", "A"])(
    "should reject invalid name: %s",
    (name) => {
      expect(
        registerSchema.safeParse({
          ...validInput,
          name,
        }).success
      ).toBe(false);
    }
  );

  it("should reject a name longer than 100 characters", () => {
    expect(
      registerSchema.safeParse({
        ...validInput,
        name: "a".repeat(101),
      }).success
    ).toBe(false);
  });

  it("should trim the name", () => {
    const result = registerSchema.parse({
      ...validInput,
      name: "  Test User  ",
    });

    expect(result.name).toBe("Test User");
  });

  it("should reject an invalid email", () => {
    expect(
      registerSchema.safeParse({
        ...validInput,
        email: "invalid-email",
      }).success
    ).toBe(false);
  });

  it("should reject an email longer than 255 characters", () => {
    expect(
      registerSchema.safeParse({
        ...validInput,
        email: `${"a".repeat(256)}@example.com`,
      }).success
    ).toBe(false);
  });

  it("should normalize the email address", () => {
    const result = registerSchema.parse({
      ...validInput,
      email: "  TEST@EXAMPLE.COM  ",
    });

    expect(result.email).toBe("test@example.com");
  });

  it("should reject passwords shorter than 8 characters", () => {
    expect(
      registerSchema.safeParse({
        ...validInput,
        password: "1234567",
        confirmPassword: "1234567",
      }).success
    ).toBe(false);
  });

  it("should accept a password of exactly 72 bytes", () => {
    const password = "a".repeat(72);

    expect(
      registerSchema.safeParse({
        ...validInput,
        password,
        confirmPassword: password,
      }).success
    ).toBe(true);
  });

  it.each([
    "a".repeat(73),
    "😀".repeat(19),
  ])(
    "should reject passwords exceeding 72 bytes",
    (password) => {
      expect(
        registerSchema.safeParse({
          ...validInput,
          password,
          confirmPassword: password,
        }).success
      ).toBe(false);
    }
  );

  it("should reject mismatched passwords", () => {
    expect(
      registerSchema.safeParse({
        ...validInput,
        confirmPassword: "DifferentPassword",
      }).success
    ).toBe(false);
  });

  it("should reject an empty confirmation password", () => {
    expect(
      registerSchema.safeParse({
        ...validInput,
        confirmPassword: "",
      }).success
    ).toBe(false);
  });

  it("should reject client-provided roles", () => {
    expect(
      registerSchema.safeParse({
        ...validInput,
        role: "admin",
      }).success
    ).toBe(false);
  });
});

describe("loginSchema", () => {
  const validInput = {
    email: "test@example.com",
    password: "Password123",
  };

  it("should accept valid login credentials", () => {
    expect(
      loginSchema.safeParse(validInput).success
    ).toBe(true);
  });

  it("should reject an invalid email", () => {
    expect(
      loginSchema.safeParse({
        ...validInput,
        email: "invalid",
      }).success
    ).toBe(false);
  });

  it("should normalize the email", () => {
    const result = loginSchema.parse({
      ...validInput,
      email: "  TEST@EXAMPLE.COM  ",
    });

    expect(result.email).toBe("test@example.com");
  });

  it("should reject an empty password", () => {
    expect(
      loginSchema.safeParse({
        ...validInput,
        password: "",
      }).success
    ).toBe(false);
  });

  it("should accept a non-empty password shorter than 8 characters", () => {
    expect(
      loginSchema.safeParse({
        ...validInput,
        password: "abc",
      }).success
    ).toBe(true);
  });

  it("should reject passwords exceeding 72 bytes", () => {
    expect(
      loginSchema.safeParse({
        ...validInput,
        password: "a".repeat(73),
      }).success
    ).toBe(false);
  });

  it("should preserve password whitespace", () => {
    const result = loginSchema.parse({
      ...validInput,
      password: " Password123 ",
    });

    expect(result.password).toBe(" Password123 ");
  });
});