import type {
  Request,
  Response,
  NextFunction,
} from "express";
import { AppError } from "../errors/app-error.js";
import type {
  AuthService,
} from "../services/auth.service.js";
import type {
  PasswordResetService,
} from "../services/password-reset.service.js";

import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/auth.validators.js";

export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordResetService: PasswordResetService
  ) {}

  register = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      // Validate and normalize request body
      const input = registerSchema.parse(req.body);

      // Execute registration business logic
      const user = await this.authService.register(input);

      // Return successful response
      res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: user,
      });
    } catch (error: unknown) {
      // Forward errors to centralized error handler
      next(error);
    }
  };
  login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Validate login request
    const input = loginSchema.parse(req.body);

    // Authenticate user
    const result = await this.authService.login(input);

    // Return successful login response
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
};
forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const input = forgotPasswordSchema.parse(req.body);
    await this.passwordResetService.requestReset(input.email);

    res.status(200).json({
      success: true,
      message: "If an account exists for that email, password reset instructions have been sent.",
    });
  } catch (error: unknown) {
    next(error);
  }
};
resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const input = resetPasswordSchema.parse(req.body);
    await this.passwordResetService.resetPassword(
      input.token,
      input.password
    );

    res.status(200).json({
      success: true,
      message: "Password reset successfully. Please sign in with your new password.",
    });
  } catch (error: unknown) {
    next(error);
  }
};
me = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    next(
      new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required"
      )
    );

    return;
  }

  res.status(200).json({
    success: true,
    data: req.user,
  });
};
}
