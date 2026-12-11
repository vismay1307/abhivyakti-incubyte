import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  BookingService,
} from "../services/booking.service.js";

import {
  bookEventSchema,
} from "../validators/booking.validators.js";

import {
  eventIdSchema,
} from "../validators/event.validators.js";

import { AppError } from "../errors/app-error.js";


export class BookingController {
  constructor(
    private readonly bookingService: BookingService
  ) {}


  bookEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {

    try {
      // User identity must come from the JWT.
      if (!req.user) {
        throw new AppError(
          401,
          "UNAUTHORIZED",
          "Authentication required"
        );
      }


      // Validate URL parameter.
      const eventId = eventIdSchema.parse(
        req.params.id
      );


      // Validate request body.
      const input = bookEventSchema.parse(
        req.body
      );


      // Execute booking.
      const booking =
        await this.bookingService.bookEvent(
          req.user.userId,
          eventId,
          input
        );


      res.status(201).json({
        success: true,
        message: "Booking confirmed successfully",
        data: booking,
      });

    } catch (error) {
      next(error);
    }
  };
}