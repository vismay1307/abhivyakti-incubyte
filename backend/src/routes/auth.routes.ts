import { Router } from "express";

import type {
  AuthController,
} from "../controllers/auth.controllers.js";

export const createAuthRouter = (
  authController: AuthController
): Router => {
  const router = Router();

  // Public registration endpoint
  router.post("/register", authController.register);

  return router;
};