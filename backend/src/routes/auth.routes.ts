import { Router } from "express";
import type { RequestHandler } from "express";

import type {
  AuthController,
} from "../controllers/auth.controllers.js";

import { createForgotPasswordRateLimit } from "../middleware/forgot-password-rate-limit.js";

export const createAuthRouter = (
  authController: AuthController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  // Public routes
  router.post("/register", authController.register);

  router.post("/login", authController.login);

  router.post(
    "/forgot-password",
    createForgotPasswordRateLimit(),
    authController.forgotPassword
  );

  router.post("/reset-password", authController.resetPassword);

  // Protected route
  router.get(
    "/me",
    authenticate,
    authController.me
  );

  return router;
};
