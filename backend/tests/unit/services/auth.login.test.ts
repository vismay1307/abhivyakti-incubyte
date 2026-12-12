import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import { AuthService } from "../../../src/services/auth.service.js";

import type {
  User,
  UserRepository,
} from "../../../src/repositories/user.repository.js";

import { comparePassword } from "../../../src/utils/password.js";
import { generateToken } from "../../../src/utils/jwt.js";

vi.mock("../../../src/utils/password.js", () => ({
  hashPassword: vi.fn(),
  comparePassword: vi.fn(),
}));

vi.mock("../../../src/utils/jwt.js", () => ({
  generateToken: vi.fn(),
}));

describe("AuthService - Login", () => {
  const input = {
    email: "test@example.com",
    password: "Password123",
  };

  const user: User = {
    id: "user-123",
    full_name: "Test User",
    email: input.email,
    password_hash: "hashed-password",
    session_version: 0,
    role: "customer",
    created_at: new Date(),
    updated_at: new Date(),
  };

  const repository = {
    findByEmail: vi.fn<UserRepository["findByEmail"]>(),
    createUser: vi.fn<UserRepository["createUser"]>(),
  };

  let authService: AuthService;

  beforeEach(() => {
    vi.resetAllMocks();

    repository.findByEmail.mockResolvedValue(user);

    vi.mocked(comparePassword).mockResolvedValue(true);

    vi.mocked(generateToken).mockReturnValue("mock-jwt-token");

    authService = new AuthService(repository);
  });

  it("should login with valid credentials", async () => {
    const result = await authService.login(input);

    expect(result).toEqual({
      token: "mock-jwt-token",
      user: {
        id: user.id,
        name: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  });

  it("should find the user by email", async () => {
    await authService.login(input);

    expect(repository.findByEmail).toHaveBeenCalledWith(
      input.email
    );
  });

  it("should reject an unknown email", async () => {
    repository.findByEmail.mockResolvedValue(null);

    await expect(
      authService.login(input)
    ).rejects.toMatchObject({
      statusCode: 401,
      code: "UNAUTHORIZED",
      message: "Invalid email or password",
    });

    expect(generateToken).not.toHaveBeenCalled();
  });

  it("should compare the supplied password with stored hash", async () => {
    await authService.login(input);

    expect(comparePassword).toHaveBeenCalledWith(
      input.password,
      user.password_hash
    );
  });

  it("should reject an incorrect password", async () => {
    vi.mocked(comparePassword).mockResolvedValue(false);

    await expect(
      authService.login(input)
    ).rejects.toMatchObject({
      statusCode: 401,
      code: "UNAUTHORIZED",
      message: "Invalid email or password",
    });

    expect(generateToken).not.toHaveBeenCalled();
  });

  it("should generate a token with the correct claims", async () => {
    await authService.login(input);

    expect(generateToken).toHaveBeenCalledWith({
      userId: user.id,
      role: user.role,
      sessionVersion: user.session_version,
    });
  });

  it("should not expose password or password hash", async () => {
    const result = await authService.login(input);

    expect(result.user).not.toHaveProperty("password");
    expect(result.user).not.toHaveProperty("password_hash");
    expect(result.user).not.toHaveProperty("passwordHash");
  });

  it("should support admin login", async () => {
    repository.findByEmail.mockResolvedValue({
      ...user,
      role: "admin",
    });

    const result = await authService.login(input);

    expect(result.user.role).toBe("admin");

    expect(generateToken).toHaveBeenCalledWith({
      userId: user.id,
      role: "admin",
    });
  });

  it("should propagate unexpected database errors", async () => {
    const error = new Error("Database unavailable");

    repository.findByEmail.mockRejectedValue(error);

    await expect(authService.login(input)).rejects.toBe(error);

    expect(generateToken).not.toHaveBeenCalled();
  });

  it("should propagate password comparison errors", async () => {
    const error = new Error("Password comparison failed");

    vi.mocked(comparePassword).mockRejectedValue(error);

    await expect(authService.login(input)).rejects.toBe(error);

    expect(generateToken).not.toHaveBeenCalled();
  });

  it("should not create a new user during login", async () => {
    await authService.login(input);

    expect(repository.createUser).not.toHaveBeenCalled();
  });
});
