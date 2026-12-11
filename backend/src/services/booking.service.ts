import type {
  Event,
} from "../repositories/event.repository.js";

import type {
  Booking,
  CreateBookingData,
} from "../repositories/booking.repository.js";

import type {
  BookEventInput,
} from "../validators/booking.validators.js";

import { AppError } from "../errors/app-error.js";


// Transaction operations required by the booking service.
export interface BookingTransaction {
  findEventForUpdate(id: string): Promise<Event | null>;

  deductSeats(
    eventId: string,
    tickets: number
  ): Promise<boolean>;

  createBooking(
    input: CreateBookingData
  ): Promise<Booking>;
}


// Abstraction for executing an atomic transaction.
export interface BookingTransactionManager {
  run<T>(
    callback: (transaction: BookingTransaction) => Promise<T>
  ): Promise<T>;
}


export type BookingResponse = {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: string;
  status: Booking["status"];
  bookingDate: string;
  cancelledAt: string | null;
  updatedAt: string;
};


// Convert database fields to API response fields.
export const toBookingResponse = (
  booking: Booking
): BookingResponse => ({
  id: booking.id,
  userId: booking.user_id,
  eventId: booking.event_id,
  tickets: booking.tickets,
  totalPrice: booking.total_price,
  status: booking.status,
  bookingDate: booking.booking_date.toISOString(),
  cancelledAt:
    booking.cancelled_at?.toISOString() ?? null,
  updatedAt: booking.updated_at.toISOString(),
});


// Calculate money using integer cents instead of floating points.
const calculateTotalPrice = (
  ticketPrice: string,
  tickets: number
): string => {
  const [whole = "0", fraction = ""] =
    ticketPrice.split(".");

  const priceInCents =
    BigInt(whole) * 100n +
    BigInt(fraction.padEnd(2, "0"));

  const totalInCents =
    priceInCents * BigInt(tickets);

  const totalWhole = totalInCents / 100n;

  const totalFraction = (totalInCents % 100n)
    .toString()
    .padStart(2, "0");

  return `${totalWhole}.${totalFraction}`;
};


export class BookingService {
  constructor(
    private readonly transactionManager:
      BookingTransactionManager
  ) {}


  async bookEvent(
    userId: string,
    eventId: string,
    input: BookEventInput
  ): Promise<BookingResponse> {

    // Defensive validation at the service layer.
    if (
      !Number.isInteger(input.tickets) ||
      input.tickets < 1 ||
      input.tickets > 2147483647
    ) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Ticket quantity must be a valid positive integer"
      );
    }


    return this.transactionManager.run(
      async (transaction) => {

        // Lock and retrieve the event.
        const event =
          await transaction.findEventForUpdate(eventId);

        if (!event) {
          throw new AppError(
            404,
            "NOT_FOUND",
            "Event not found"
          );
        }


        // Validate event start time.
        if (event.event_date.getTime() <= Date.now()) {
          throw new AppError(
            400,
            "EVENT_ALREADY_STARTED",
            "Cannot book an event that has already started"
          );
        }


        // Validate available seats.
        if (input.tickets > event.available_seats) {
          throw new AppError(
            409,
            "INSUFFICIENT_SEATS",
            "Not enough seats available"
          );
        }


        // Calculate exact booking price.
        const totalPrice = calculateTotalPrice(
          event.ticket_price,
          input.tickets
        );


        // Deduct seats.
        const seatsDeducted =
          await transaction.deductSeats(
            eventId,
            input.tickets
          );

        if (!seatsDeducted) {
          throw new AppError(
            409,
            "INSUFFICIENT_SEATS",
            "Not enough seats available"
          );
        }


        // Create booking inside the same transaction.
        const booking =
          await transaction.createBooking({
            user_id: userId,
            event_id: eventId,
            tickets: input.tickets,
            total_price: totalPrice,
          });


        return toBookingResponse(booking);
      }
    );
  }
}