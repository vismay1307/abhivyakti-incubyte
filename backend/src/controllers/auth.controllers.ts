import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type {
  AuthService,
} from "../services/auth.service.js";

import {
  registerSchema,
} from "../validators/auth.validators.js";

export class AuthController {
  constructor(
    private readonly authService: AuthService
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
}