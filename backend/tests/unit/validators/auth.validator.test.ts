import { describe, it, expect } from "vitest";
import { registerSchema } from "../../../src/validators/auth.validators.js";

describe("Registration Validation", () => {
  // Reusable valid registration data
  const validRegistration = {
    name: "Vismay Thakkar",
    email: "vismay@example.com",
    password: "Password123",
  };

  // 1. Valid registration
  describe("Valid registration", () => {
    it("should accept valid registration data", () => {
      const result = registerSchema.safeParse(validRegistration);

      expect(result.success).toBe(true);
    });
  });

  // 2. Required fields
  describe("Required fields", () => {
    it("should reject registration without a name", () => {
      const result = registerSchema.safeParse({
        email: validRegistration.email,
        password: validRegistration.password,
      });

      expect(result.success).toBe(false);
    });

    it("should reject registration without an email", () => {
      const result = registerSchema.safeParse({
        name: validRegistration.name,
        password: validRegistration.password,
      });

      expect(result.success).toBe(false);
    });

    it("should reject registration without a password", () => {
      const result = registerSchema.safeParse({
        name: validRegistration.name,
        email: validRegistration.email,
      });

      expect(result.success).toBe(false);
    });
  });

  // 3. Name validation
  describe("Name validation", () => {
    it("should reject an empty name", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        name: "",
      });

      expect(result.success).toBe(false);
    });

    it("should reject a name shorter than 2 characters", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        name: "A",
      });

      expect(result.success).toBe(false);
    });

    it("should accept a name with exactly 2 characters", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        name: "AB",
      });

      expect(result.success).toBe(true);
    });

    it("should accept a name with exactly 100 characters", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        name: "A".repeat(100),
      });

      expect(result.success).toBe(true);
    });

    it("should reject a name longer than 100 characters", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        name: "A".repeat(101),
      });

      expect(result.success).toBe(false);
    });
  });

  // 4. Email validation
  describe("Email validation", () => {
    it("should reject an empty email", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        email: "",
      });

      expect(result.success).toBe(false);
    });

    it.each([
      "invalid-email",
      "vismay@",
      "@example.com",
      "vismay@example",
      "vismay example@example.com",
    ])("should reject invalid email: %s", (email) => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        email,
      });

      expect(result.success).toBe(false);
    });

    it("should accept a valid email address", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        email: "user@example.com",
      });

      expect(result.success).toBe(true);
    });

    it("should convert email to lowercase", () => {
      const result = registerSchema.parse({
        ...validRegistration,
        email: "VISMAY@EXAMPLE.COM",
      });

      expect(result.email).toBe("vismay@example.com");
    });

    it("should remove surrounding whitespace from email", () => {
      const result = registerSchema.parse({
        ...validRegistration,
        email: "  vismay@example.com  ",
      });

      expect(result.email).toBe("vismay@example.com");
    });

    it("should trim and lowercase email together", () => {
      const result = registerSchema.parse({
        ...validRegistration,
        email: "  VISMAY@EXAMPLE.COM  ",
      });

      expect(result.email).toBe("vismay@example.com");
    });
  });

  // 5. Password validation
  describe("Password validation", () => {
    it("should reject an empty password", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        password: "",
      });

      expect(result.success).toBe(false);
    });

    it("should reject a password shorter than 8 characters", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        password: "Pass123",
      });

      expect(result.success).toBe(false);
    });

    it("should accept a password with exactly 8 characters", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        password: "Pass1234",
      });

      expect(result.success).toBe(true);
    });

    it("should accept a password with exactly 72 ASCII bytes", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        password: "a".repeat(72),
      });

      expect(result.success).toBe(true);
    });

    it("should reject a password exceeding 72 ASCII bytes", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        password: "a".repeat(73),
      });

      expect(result.success).toBe(false);
    });

    it("should accept a multibyte password with exactly 72 UTF-8 bytes", () => {
      const password = "é".repeat(36);

      expect(Buffer.byteLength(password, "utf8")).toBe(72);

      const result = registerSchema.safeParse({
        ...validRegistration,
        password,
      });

      expect(result.success).toBe(true);
    });

    it("should reject a multibyte password exceeding 72 UTF-8 bytes", () => {
      const password = "é".repeat(36) + "a";

      expect(Buffer.byteLength(password, "utf8")).toBe(73);

      const result = registerSchema.safeParse({
        ...validRegistration,
        password,
      });

      expect(result.success).toBe(false);
    });

    it("should preserve the original password without normalization", () => {
      const password = "  Password123  ";

      const result = registerSchema.parse({
        ...validRegistration,
        password,
      });

      expect(result.password).toBe(password);
    });
  });

  // 6. Role validation
  describe("Role validation", () => {
    it("should reject registration with an ADMIN role", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        role: "ADMIN",
      });

      expect(result.success).toBe(false);
    });

    it("should reject registration with a USER role", () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        role: "USER",
      });

      expect(result.success).toBe(false);
    });
  });
});