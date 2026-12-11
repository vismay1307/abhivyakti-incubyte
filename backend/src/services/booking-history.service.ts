import type {
  BookingRepository,
} from "../repositories/booking.repository.js";

import {
  toBookingResponse,
  type BookingResponse,
} from "./booking.service.js";

export type BookingHistoryRepository = Pick<
  BookingRepository,
  "findByUserIdWithEvents"
>;

export type BookingHistoryResponse = BookingResponse & {
  event: {
    id: string;
    name: string;
    venue: string;
    category: string;
    eventDate: string;
  };
};

export class BookingHistoryService {
  constructor(
    private readonly bookingRepository:
      BookingHistoryRepository
  ) {}

  async getMyBookings(
    userId: string
  ): Promise<BookingHistoryResponse[]> {
    const records =
      await this.bookingRepository.findByUserIdWithEvents(
        userId
      );

    return records.map(({ booking, event }) => ({
      ...toBookingResponse(booking),

      event: {
        id: event.id,
        name: event.name,
        venue: event.venue,
        category: event.category,
        eventDate: event.event_date.toISOString(),
      },
    }));
  }
}