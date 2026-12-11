import type {
  UserRepository,
  User,
} from "../repositories/user.repository.js";

import type {
  RegisterInput,
} from "../validators/auth.validators.js";

import { hashPassword } from "../utils/password.js";

import { AppError } from "../errors/app-error.js";

// Repository methods required by AuthService
export type AuthUserRepository = Pick<
  UserRepository,
  "findByEmail" | "createUser"
>;

// Safe user information returned to the controller
export type RegisteredUser = {
  id: User["id"];
  name: User["full_name"];
  email: User["email"];
  role: User["role"];
};

// Check PostgreSQL unique constraint violation
const isUniqueViolation = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  // Direct PostgreSQL error
  if ("code" in error && error.code === "23505") {
    return true;
  }

  // PostgreSQL error wrapped by Drizzle
  if ("cause" in error) {
    const cause = error.cause;

    return (
      typeof cause === "object" &&
      cause !== null &&
      "code" in cause &&
      cause.code === "23505"
    );
  }

  return false;
};

export class AuthService {
  constructor(
    private readonly userRepository: AuthUserRepository
  ) {}

  async register(
    input: RegisterInput
  ): Promise<RegisteredUser> {
    // 1. Check whether the email is already registered
    const existingUser =
      await this.userRepository.findByEmail(input.email);

    if (existingUser) {
      throw new AppError(
        409,
        "CONFLICT",
        "Email already registered"
      );
    }

    // 2. Hash the plain-text password
    const hashedPassword = await hashPassword(
      input.password
    );

    let user: User;

    // 3. Create the user
    try {
      user = await this.userRepository.createUser({
        full_name: input.name,
        email: input.email,
        password_hash: hashedPassword,
      });
    } catch (error: unknown) {
      // Prevent concurrent duplicate registrations
      if (isUniqueViolation(error)) {
        throw new AppError(
          409,
          "CONFLICT",
          "Email already registered"
        );
      }

      throw error;
    }

    // 4. Return only safe user information
    return {
      id: user.id,
      name: user.full_name,
      email: user.email,
      role: user.role,
    };
  }
}