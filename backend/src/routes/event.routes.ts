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

  // Admin only
  router.post(
    "/",
    authenticate,
    requireRole("admin"),
    eventController.createEvent
  );

  // Any authenticated user
  router.get(
    "/",
    authenticate,
    eventController.getUpcomingEvents
  );
router.put(
  "/:id",
  authenticate,
  requireRole("admin"),
  eventController.updateEvent
);
router.delete(
  "/:id",
  authenticate,
  requireRole("admin"),
  eventController.deleteEvent
);
  return router;
};