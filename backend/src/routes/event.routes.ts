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

  // CREATE EVENT — Admin only
  router.post(
    "/",
    authenticate,
    requireRole("admin"),
    eventController.createEvent
  );

  // UPCOMING EVENTS — Authenticated users
  router.get(
    "/",
    authenticate,
    eventController.getUpcomingEvents
  );

  // SEARCH EVENTS — Authenticated users
  router.get(
    "/search",
    authenticate,
    eventController.searchEvents
  );

  // UPDATE EVENT — Admin only
  router.put(
    "/:id",
    authenticate,
    requireRole("admin"),
    eventController.updateEvent
  );

  // DELETE EVENT — Admin only
  router.delete(
    "/:id",
    authenticate,
    requireRole("admin"),
    eventController.deleteEvent
  );

  // ADD SEATS — Admin only
  router.post(
    "/:id/add-seats",
    authenticate,
    requireRole("admin"),
    eventController.addSeats
  );

  return router;
};