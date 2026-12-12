import type { Event } from "./event.types";

export interface CreateEventRequest {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: number;
  availableSeats: number;
}

export type UpdateEventRequest =
  Partial<CreateEventRequest>;

export interface AddSeatsRequest {
  seats: number;
}

export interface AdminEventResponse {
  success: true;
  message: string;
  data: Event;
}

export interface DeleteEventResponse {
  success: true;
  message: string;
}