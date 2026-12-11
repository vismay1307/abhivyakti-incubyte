import type {
  Event,
  EventRepository,
} from "../repositories/event.repository.js";

import type {
  CreateEventInput,
} from "../validators/event.validators.js";

import { AppError } from "../errors/app-error.js";

// Repository dependency required by the service
export type EventServiceRepository = Pick<
  EventRepository,
  "findByEventCode" | "createEvent"
>;

// Public API response format
export type EventResponse = {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: number;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
};

// Convert database fields into API response fields
const toEventResponse = (
  event: Event
): EventResponse => {
  return {
    id: event.id,
    eventCode: event.event_code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    eventDate: event.event_date.toISOString(),
    ticketPrice: Number(event.ticket_price),
    availableSeats: event.available_seats,
    createdAt: event.created_at.toISOString(),
    updatedAt: event.updated_at.toISOString(),
  };
};

// PostgreSQL unique constraint violation
const isUniqueViolation = (
  error: unknown
): boolean => {
  if (
    typeof error !== "object" ||
    error === null
  ) {
    return false;
  }

  if (
    "code" in error &&
    error.code === "23505"
  ) {
    return true;
  }

  // Drizzle may wrap the original PostgreSQL error
  if ("cause" in error) {
    const cause = error.cause;

    return (
      typeof cause === "object" &&
      cause !== null &&
      "code" in cause &&
      cause.code === "23505"
    );
  }

  return false;
};

export class EventService {
  constructor(
    private readonly eventRepository: EventServiceRepository
  ) {}

  async createEvent(
    input: CreateEventInput
  ): Promise<EventResponse> {
    // Check for an existing event code
    const existingEvent =
      await this.eventRepository.findByEventCode(
        input.eventCode
      );

    if (existingEvent) {
      throw new AppError(
        409,
        "CONFLICT",
        "Event code already exists"
      );
    }

    let event: Event;

    try {
      // Convert API input into database format
      event = await this.eventRepository.createEvent({
        event_code: input.eventCode,
        name: input.name,
        venue: input.venue,
        category: input.category,
        event_date: new Date(input.eventDate),
        ticket_price: input.ticketPrice.toFixed(2),
        available_seats: input.availableSeats,
      });
    } catch (error: unknown) {
      // Handle concurrent duplicate requests
      if (isUniqueViolation(error)) {
        throw new AppError(
          409,
          "CONFLICT",
          "Event code already exists"
        );
      }

      throw error;
    }

    return toEventResponse(event);
  }
}