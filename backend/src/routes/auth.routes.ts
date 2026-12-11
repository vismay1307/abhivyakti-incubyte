import { Router } from "express";

import type {
  AuthController,
} from "../controllers/auth.controllers.js";

import { authenticate } from "../middleware/auth.middleware.js";

export const createAuthRouter = (
  authController: AuthController
): Router => {
  const router = Router();

  // Public routes
  router.post("/register", authController.register);

  router.post("/login", authController.login);

  // Protected route
  router.get(
    "/me",
    authenticate,
    authController.me
  );

  return router;
};