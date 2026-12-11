import { Router } from "express";

import type {
  EventController,
} from "../controllers/event.controllers.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import {
  requireRole,
} from "../middleware/role.middleware.js";

export const createEventRouter = (
  eventController: EventController
): Router => {
  const router = Router();

  router.post(
    "/",
    authenticate,
    requireRole("admin"),
    eventController.createEvent
  );

  return router;
};