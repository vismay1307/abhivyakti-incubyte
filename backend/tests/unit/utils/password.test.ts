import { describe, it, expect } from "vitest";
import bcrypt from "bcrypt";

import {
  hashPassword,
  comparePassword,
} from "../../../src/utils/password.js";

describe("Password Utility", () => {
  const password = "Password@123";

  // 1. Password Hashing
  describe("hashPassword", () => {
    it("should return a hashed password", async () => {
      const hash = await hashPassword(password);

      expect(typeof hash).toBe("string");
      expect(hash.length).toBeGreaterThan(0);
    });

    it("should not return the original plain-text password", async () => {
      const hash = await hashPassword(password);

      expect(hash).not.toBe(password);
    });

    it("should generate different hashes for the same password", async () => {
      const firstHash = await hashPassword(password);
      const secondHash = await hashPassword(password);

      expect(firstHash).not.toBe(secondHash);
    });

    it("should generate a valid bcrypt hash", async () => {
      const hash = await hashPassword(password);

      const isValid = await bcrypt.compare(password, hash);

      expect(isValid).toBe(true);
    });

    it("should use 12 salt rounds", async () => {
      const hash = await hashPassword(password);

      expect(bcrypt.getRounds(hash)).toBe(12);
    });
  });

  // 2. Password Comparison
  describe("comparePassword", () => {
    it("should return true for the correct password", async () => {
      const hash = await bcrypt.hash(password, 12);

      const result = await comparePassword(password, hash);

      expect(result).toBe(true);
    });

    it("should return false for an incorrect password", async () => {
      const hash = await bcrypt.hash(password, 12);

      const result = await comparePassword(
        "WrongPassword123",
        hash
      );

      expect(result).toBe(false);
    });

    it("should perform case-sensitive password comparison", async () => {
      const hash = await bcrypt.hash(password, 12);

      const result = await comparePassword(
        password.toLowerCase(),
        hash
      );

      expect(result).toBe(false);
    });

    it("should return false for an empty password", async () => {
      const hash = await bcrypt.hash(password, 12);

      const result = await comparePassword("", hash);

      expect(result).toBe(false);
    });
  });

  // 3. Special Password Cases
  describe("Special password cases", () => {
    it("should preserve whitespace in passwords", async () => {
      const originalPassword = "  Password123  ";

      const hash = await hashPassword(originalPassword);

      expect(
        await comparePassword(originalPassword, hash)
      ).toBe(true);

      expect(
        await comparePassword(originalPassword.trim(), hash)
      ).toBe(false);
    });

    it("should support Unicode passwords", async () => {
      const unicodePassword = "Password@é😊123";

      const hash = await hashPassword(unicodePassword);

      const result = await comparePassword(
        unicodePassword,
        hash
      );

      expect(result).toBe(true);
    });
  });
});