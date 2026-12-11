import type {
  Booking,
} from "../repositories/booking.repository.js";

import type {
  Event,
} from "../repositories/event.repository.js";

import {
  toBookingResponse,
  type BookingResponse,
} from "./booking.service.js";

import { AppError } from "../errors/app-error.js";

export interface CancellationTransaction {
  findBookingForUpdate(
    id: string
  ): Promise<Booking | null>;

  findEventForUpdate(
    id: string
  ): Promise<Event | null>;

  markAsCancelled(
    id: string
  ): Promise<Booking | null>;

  restoreSeats(
    eventId: string,
    tickets: number
  ): Promise<boolean>;
}

export interface CancellationTransactionManager {
  run<T>(
    callback: (
      transaction: CancellationTransaction
    ) => Promise<T>
  ): Promise<T>;
}

export class CancellationService {
  constructor(
    private readonly transactionManager:
      CancellationTransactionManager
  ) {}

  async cancelBooking(
    userId: string,
    bookingId: string
  ): Promise<BookingResponse> {
    return this.transactionManager.run(
      async (transaction) => {
        // 1. Lock the booking row.
        const booking =
          await transaction.findBookingForUpdate(
            bookingId
          );

        if (!booking) {
          throw new AppError(
            404,
            "NOT_FOUND",
            "Booking not found"
          );
        }

        // 2. Validate ownership.
        if (booking.user_id !== userId) {
          throw new AppError(
            403,
            "FORBIDDEN",
            "You can only cancel your own bookings"
          );
        }

        // 3. Prevent duplicate cancellation.
        if (booking.status === "cancelled") {
          throw new AppError(
            409,
            "BOOKING_ALREADY_CANCELLED",
            "Booking has already been cancelled"
          );
        }

        // 4. Lock the associated event.
        const event =
          await transaction.findEventForUpdate(
            booking.event_id
          );

        if (!event) {
          throw new AppError(
            404,
            "NOT_FOUND",
            "Event not found"
          );
        }

        // 5. Validate event start time.
        if (event.event_date.getTime() <= Date.now()) {
          throw new AppError(
            400,
            "EVENT_ALREADY_STARTED",
            "Cannot cancel a booking after the event has started"
          );
        }

        // 6. Update booking status.
        const cancelledBooking =
          await transaction.markAsCancelled(
            bookingId
          );

        if (!cancelledBooking) {
          throw new AppError(
            409,
            "BOOKING_ALREADY_CANCELLED",
            "Booking has already been cancelled"
          );
        }

        // 7. Restore original booked seats.
        const restored =
          await transaction.restoreSeats(
            booking.event_id,
            booking.tickets
          );

        if (!restored) {
          throw new AppError(
            409,
            "SEAT_RESTORATION_FAILED",
            "Unable to restore booked seats"
          );
        }

        // 8. Return cancelled booking.
        return toBookingResponse(cancelledBooking);
      }
    );
  }
}