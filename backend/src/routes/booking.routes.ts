import { Router } from "express";

import type {
  BookingsController,
} from "../controllers/bookings.controllers.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

export const createBookingRouter = (
  controller: BookingsController
): Router => {
  const router = Router();

  router.get(
    "/me",
    authenticate,
    controller.getMyBookings
  );

  return router;
};