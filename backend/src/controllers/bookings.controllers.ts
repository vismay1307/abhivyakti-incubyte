import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type {
  BookingHistoryService,
} from "../services/booking-history.service.js";

import { AppError } from "../errors/app-error.js";

export class BookingsController {
  constructor(
    private readonly bookingHistoryService:
      BookingHistoryService
  ) {}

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
}