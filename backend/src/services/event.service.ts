import type {
  Event,
  EventRepository,
  UpdateEventData,
} from "../repositories/event.repository.js";
import type {
  CreateEventInput,
  UpdateEventInput,
  SearchEventInput,AddSeatsInput
} from "../validators/event.validators.js";
import { AppError } from "../errors/app-error.js";
import { hasPostgresErrorCode } from "../utils/postgres-error.js";

// Repository dependency required by the service
export type EventServiceRepository = Pick<
  EventRepository,
  | "findByEventCode"
  | "createEvent"
  | "findUpcomingEvents"
  | "findById"
  | "updateEvent"
  | "deleteEvent"
  | "searchEvents"
  | "addSeats"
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

// Keep database diagnostics safe for CI logs: never include SQL or parameters.
const getDatabaseErrorDiagnostics = (error: unknown) => {
  const causes: Array<{
    name?: string;
    code?: string;
    constraint?: string;
  }> = [];
  const seen = new Set<object>();
  let current: unknown = error;

  while (
    typeof current === "object" &&
    current !== null &&
    !seen.has(current) &&
    causes.length < 5
  ) {
    seen.add(current);
    const item: { name?: string; code?: string; constraint?: string } = {};

    if ("name" in current && typeof current.name === "string") {
      item.name = current.name;
    }
    if ("code" in current && typeof current.code === "string") {
      item.code = current.code;
    }
    if (
      "constraint" in current &&
      typeof current.constraint === "string"
    ) {
      item.constraint = current.constraint;
    }

    causes.push(item);
    current = "cause" in current ? current.cause : undefined;
  }

  return causes;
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
      if (hasPostgresErrorCode(error, "23505")) {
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
   async getUpcomingEvents(): Promise<EventResponse[]> {
    const events =
      await this.eventRepository.findUpcomingEvents();

    return events.map(toEventResponse);
  }
  async updateEvent(
  id: string,
  input: UpdateEventInput
): Promise<EventResponse> {
  // Check whether event exists
  const existingEvent =
    await this.eventRepository.findById(id);

  if (!existingEvent) {
    throw new AppError(
      404,
      "NOT_FOUND",
      "Event not found"
    );
  }

  // Check duplicate event code
  if (input.eventCode !== undefined) {
    const duplicate =
      await this.eventRepository.findByEventCode(
        input.eventCode
      );

    if (duplicate && duplicate.id !== id) {
      throw new AppError(
        409,
        "CONFLICT",
        "Event code already exists"
      );
    }
  }

  // Only update fields provided by the user
  const updateData: UpdateEventData = {};

  if (input.eventCode !== undefined) {
    updateData.event_code = input.eventCode;
  }

  if (input.name !== undefined) {
    updateData.name = input.name;
  }

  if (input.venue !== undefined) {
    updateData.venue = input.venue;
  }

  if (input.category !== undefined) {
    updateData.category = input.category;
  }

  if (input.eventDate !== undefined) {
    updateData.event_date = new Date(input.eventDate);
  }

  if (input.ticketPrice !== undefined) {
    updateData.ticket_price =
      input.ticketPrice.toFixed(2);
  }

  if (input.availableSeats !== undefined) {
    updateData.available_seats = input.availableSeats;
  }

  let updatedEvent: Event | null;

  try {
    updatedEvent =
      await this.eventRepository.updateEvent(
        id,
        updateData
      );
  } catch (error: unknown) {
    if (hasPostgresErrorCode(error, "23505")) {
      throw new AppError(
        409,
        "CONFLICT",
        "Event code already exists"
      );
    }

    throw error;
  }

  if (!updatedEvent) {
    throw new AppError(
      404,
      "NOT_FOUND",
      "Event not found"
    );
  }

  return toEventResponse(updatedEvent);
}
async deleteEvent(id: string): Promise<void> {
  let deleted: boolean;

  try {
    deleted = await this.eventRepository.deleteEvent(id);
  } catch (error: unknown) {
    // PostgreSQL foreign key violation.
    if (hasPostgresErrorCode(error, "23503")) {
      throw new AppError(
        409,
        "EVENT_HAS_BOOKINGS",
        "Cannot delete an event with existing bookings"
      );
    }

    console.error("Event deletion database error", {
      causes: getDatabaseErrorDiagnostics(error),
    });

    throw error;
  }

  if (!deleted) {
    throw new AppError(
      404,
      "NOT_FOUND",
      "Event not found"
    );
  }
}
async searchEvents(
  filters: SearchEventInput
): Promise<EventResponse[]> {
  const events =
    await this.eventRepository.searchEvents(filters);

  return events.map(toEventResponse);
}
async addSeats(
  id: string,
  input: AddSeatsInput
): Promise<EventResponse> {
  let event: Event | null;

  try {
    // Repository performs an atomic database update
    event = await this.eventRepository.addSeats(
      id,
      input.seats
    );
  } catch (error: unknown) {
    // Handle PostgreSQL integer overflow
    if (hasPostgresErrorCode(error, "22003")) {
      throw new AppError(
        400,
        "SEAT_LIMIT_EXCEEDED",
        "Available seats exceed the maximum allowed limit"
      );
    }

    throw error;
  }

  // Event does not exist
  if (!event) {
    throw new AppError(
      404,
      "NOT_FOUND",
      "Event not found"
    );
  }

  return toEventResponse(event);
}
}
