import {
  describe,
  it,
  expect,
  beforeEach,
  vi,
} from "vitest";

import { AuthService } from "../../../src/services/auth.service.js";

import type {
  User,
  UserRepository,
} from "../../../src/repositories/user.repository.js";

import { hashPassword } from "../../../src/utils/password.js";

// Mock password hashing utility
vi.mock("../../../src/utils/password.js", () => ({
  hashPassword: vi.fn(),
}));

describe("Auth Service - Registration", () => {
  const validInput = {
    name: "Test User",
    email: "test@example.com",
    password: "Password123",
  };

  const hashedPassword = "mocked-password-hash";

  // Mock user returned from database
  const createdUser: User = {
    id: "123e4567-e89b-12d3-a456-426614174000",
    full_name: validInput.name,
    email: validInput.email,
    password_hash: hashedPassword,
    session_version: 0,
    role: "customer",
    created_at: new Date("2026-01-01"),
    updated_at: new Date("2026-01-01"),
  };

  // Mock repository methods
  const mockUserRepository = {
    findByEmail: vi.fn<UserRepository["findByEmail"]>(),
    createUser: vi.fn<UserRepository["createUser"]>(),
  };

  const mockedHashPassword = vi.mocked(hashPassword);

  let authService: AuthService;

  beforeEach(() => {
    vi.resetAllMocks();

    mockUserRepository.findByEmail.mockResolvedValue(null);

    mockUserRepository.createUser.mockResolvedValue(
      createdUser
    );

    mockedHashPassword.mockResolvedValue(hashedPassword);

    authService = new AuthService(mockUserRepository);
  });

  // 1. Successful registration
  it("should register a new user successfully", async () => {
    const result = await authService.register(validInput);

    expect(result).toEqual({
      id: createdUser.id,
      name: createdUser.full_name,
      email: createdUser.email,
      role: "customer",
    });
  });

  // 2. Email lookup
  it("should check whether the email already exists", async () => {
    await authService.register(validInput);

    expect(
      mockUserRepository.findByEmail
    ).toHaveBeenCalledExactlyOnceWith(validInput.email);
  });

  // 3. Duplicate email
  it("should reject an already registered email", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(
      createdUser
    );

    await expect(
      authService.register(validInput)
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "CONFLICT",
    });
  });

  // 4. Avoid unnecessary hashing
  it("should not hash password for an existing email", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(
      createdUser
    );

    await expect(
      authService.register(validInput)
    ).rejects.toThrow();

    expect(mockedHashPassword).not.toHaveBeenCalled();
  });

  // 5. Prevent duplicate insertion
  it("should not create a user for an existing email", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(
      createdUser
    );

    await expect(
      authService.register(validInput)
    ).rejects.toThrow();

    expect(
      mockUserRepository.createUser
    ).not.toHaveBeenCalled();
  });

  // 6. Password hashing
  it("should hash the password before creating the user", async () => {
    await authService.register(validInput);

    expect(
      mockedHashPassword
    ).toHaveBeenCalledExactlyOnceWith(validInput.password);
  });

  // 7. Database field mapping
  it("should create a user with correct database fields", async () => {
    await authService.register(validInput);

    expect(
      mockUserRepository.createUser
    ).toHaveBeenCalledExactlyOnceWith({
      full_name: validInput.name,
      email: validInput.email,
      password_hash: hashedPassword,
    });
  });

  // 8. Sensitive data protection
  it("should not expose password information", async () => {
    const result = await authService.register(validInput);

    expect(result).not.toHaveProperty("password");
    expect(result).not.toHaveProperty("password_hash");
    expect(result).not.toHaveProperty("passwordHash");
  });

  // 9. Default role
  it("should return customer as the registered role", async () => {
    const result = await authService.register(validInput);

    expect(result.role).toBe("customer");
  });

  // 10. PostgreSQL unique constraint error
  it("should handle PostgreSQL unique constraint violations", async () => {
    const databaseError = Object.assign(
      new Error("Duplicate email"),
      {
        code: "23505",
      }
    );

    mockUserRepository.createUser.mockRejectedValue(
      databaseError
    );

    await expect(
      authService.register(validInput)
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "CONFLICT",
    });
  });

  // 11. Drizzle wrapped error
  it("should handle unique violations wrapped by Drizzle", async () => {
    const postgresError = Object.assign(
      new Error("Duplicate email"),
      {
        code: "23505",
      }
    );

    const drizzleError = new Error("Failed query", {
      cause: postgresError,
    });

    mockUserRepository.createUser.mockRejectedValue(
      drizzleError
    );

    await expect(
      authService.register(validInput)
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "CONFLICT",
    });
  });

  // 12. Unexpected database failure
  it("should propagate unexpected database errors", async () => {
    const databaseError = new Error(
      "Database unavailable"
    );

    mockUserRepository.createUser.mockRejectedValue(
      databaseError
    );

    await expect(
      authService.register(validInput)
    ).rejects.toBe(databaseError);
  });

  // 13. Password hashing failure
  it("should not create user when password hashing fails", async () => {
    const hashingError = new Error(
      "Password hashing failed"
    );

    mockedHashPassword.mockRejectedValue(hashingError);

    await expect(
      authService.register(validInput)
    ).rejects.toBe(hashingError);

    expect(
      mockUserRepository.createUser
    ).not.toHaveBeenCalled();
  });
});
