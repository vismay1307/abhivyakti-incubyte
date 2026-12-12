import { Router } from "express";
import type { RequestHandler } from "express";

import {
  EventController,
} from "../controllers/event.controllers.js";

import {
  BookingController,
} from "../controllers/booking.controllers.js";

import {
  requireRole,
} from "../middleware/role.middleware.js";


export const createEventRouter = (
  controller: EventController,
  bookingController: BookingController,
  authenticate: RequestHandler
): Router => {

  const router = Router();


  router.post(
    "/",
    authenticate,
    requireRole("admin"),
    controller.createEvent
  );


  router.get(
    "/",
    authenticate,
    controller.getUpcomingEvents
  );


  router.get(
    "/search",
    authenticate,
    controller.searchEvents
  );


  router.put(
    "/:id",
    authenticate,
    requireRole("admin"),
    controller.updateEvent
  );


  router.delete(
    "/:id",
    authenticate,
    requireRole("admin"),
    controller.deleteEvent
  );


  router.post(
    "/:id/add-seats",
    authenticate,
    requireRole("admin"),
    controller.addSeats
  );


  // NEW: Book event tickets.
  router.post(
    "/:id/book",
    authenticate,
    bookingController.bookEvent
  );


  return router;
};
