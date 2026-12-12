import { Router } from "express";
import type { RequestHandler } from "express";

import type {
  AuthController,
} from "../controllers/auth.controllers.js";

import { createOtpRateLimit } from "../middleware/otp-rate-limit.js";
import { registerSchema, loginSchema, forgotPasswordSchema, challengeIdSchema } from "../validators/auth.validators.js";

export const createAuthRouter = (
  authController: AuthController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  // Public routes
  router.post("/register", createOtpRateLimit(registerSchema), authController.register);
  router.post("/register/verify", authController.verifyRegistration);

  router.post("/login", createOtpRateLimit(loginSchema), authController.login);
  router.post("/login/verify", authController.verifyLogin);
  router.post("/otp/resend", createOtpRateLimit(challengeIdSchema), authController.resendOtp);

  router.post(
    "/forgot-password",
    createOtpRateLimit(forgotPasswordSchema),
    authController.forgotPassword
  );

  router.post("/password-reset/verify", authController.verifyPasswordReset);
  router.post("/reset-password", authController.resetPassword);

  // Protected route
  router.get(
    "/me",
    authenticate,
    authController.me
  );

  return router;
};
