import { Router } from "express";
import type { RequestHandler } from "express";

import type {
  BookingsController,
} from "../controllers/bookings.controllers.js";

export const createBookingRouter = (
  controller: BookingsController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  // Get authenticated user's booking history.
  router.get(
    "/me",
    authenticate,
    controller.getMyBookings
  );

  // Cancel authenticated user's booking.
  router.post(
    "/:id/cancel",
    authenticate,
    controller.cancelBooking
  );

  return router;
};
