import { apiClient } from "./client";

import type {
  Booking,
  BookingHistory,
  BookEventRequest,
  BookingResponse,
  BookingsResponse,
} from "../types/booking.types";

export async function bookEvent(
  eventId: string,
  input: BookEventRequest
): Promise<Booking> {
  const response =
    await apiClient.post<BookingResponse>(
      `/events/${eventId}/book`,
      {
        tickets: input.tickets,
      }
    );

  return response.data.data;
}

export async function getMyBookings(
  signal?: AbortSignal
): Promise<BookingHistory[]> {
  const response =
    await apiClient.get<BookingsResponse>(
      "/bookings/me",
      { signal }
    );

  return response.data.data;
}

export async function cancelBooking(
  bookingId: string
): Promise<Booking> {
  const response =
    await apiClient.post<BookingResponse>(
      `/bookings/${bookingId}/cancel`
    );

  return response.data.data;
}