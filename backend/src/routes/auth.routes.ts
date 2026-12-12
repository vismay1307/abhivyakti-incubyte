import { Router } from "express";

import type {
  AuthController,
} from "../controllers/auth.controllers.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { createForgotPasswordRateLimit } from "../middleware/forgot-password-rate-limit.js";

export const createAuthRouter = (
  authController: AuthController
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

  // Protected route
  router.get(
    "/me",
    authenticate,
    authController.me
  );

  return router;
};
