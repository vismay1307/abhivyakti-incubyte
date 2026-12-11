import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type {
  BookingHistoryService,
} from "../services/booking-history.service.js";

import type {
  CancellationService,
} from "../services/cancellation.service.js";

import {
  bookingIdSchema,
} from "../validators/booking.validators.js";

import { AppError } from "../errors/app-error.js";

export class BookingsController {
  constructor(
    private readonly bookingHistoryService:
      BookingHistoryService,

    private readonly cancellationService:
      CancellationService
  ) {}

  // GET /api/bookings/me
  getMyBookings = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(
          401,
          "UNAUTHORIZED",
          "Authentication required"
        );
      }

      const bookings =
        await this.bookingHistoryService.getMyBookings(
          req.user.userId
        );

      res.status(200).json({
        success: true,
        data: bookings,
      });
    } catch (error) {
      next(error);
    }
  };

  // POST /api/bookings/:id/cancel
  cancelBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(
          401,
          "UNAUTHORIZED",
          "Authentication required"
        );
      }

      const bookingId = bookingIdSchema.parse(
        req.params.id
      );

      const booking =
        await this.cancellationService.cancelBooking(
          req.user.userId,
          bookingId
        );

      res.status(200).json({
        success: true,
        message: "Booking cancelled successfully",
        data: booking,
      });
    } catch (error) {
      next(error);
    }
  };
}