import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type { AuthService } from "../services/auth.service.js";

import { registerSchema } from "../validators/auth.validators.js";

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
      // 1. Validate and normalize the request body
      const input = registerSchema.parse(req.body);

      // 2. Execute registration business logic
      const user = await this.authService.register(input);

      // 3. Return successful HTTP response
      res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: user,
      });
    } catch (error: unknown) {
      // 4. Forward errors to centralized error middleware
      next(error);
    }
  };
}