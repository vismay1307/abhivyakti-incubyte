export type BookingStatus =
  | "confirmed"
  | "cancelled";

export interface BookEventRequest {
  tickets: number;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: string;
  status: BookingStatus;
  bookingDate: string;
  cancelledAt: string | null;
  updatedAt: string;
}

export interface BookingEvent {
  id: string;
  name: string;
  venue: string;
  category: string;
  eventDate: string;
}

export interface BookingHistory extends Booking {
  event: BookingEvent;
}

export interface BookingResponse {
  success: true;
  message: string;
  data: Booking;
}

export interface BookingsResponse {
  success: true;
  data: BookingHistory[];
}