import type {
  Event,
} from "../types/event.types";

export type EventAvailability =
  | "available"
  | "sold-out"
  | "started"
  | "unavailable";

export function getEventAvailability(
  event: Pick<Event, "eventDate" | "availableSeats">,
  now = Date.now()
): EventAvailability {
  const startTime = new Date(
    event.eventDate
  ).getTime();

  if (!Number.isFinite(startTime)) {
    return "unavailable";
  }

  if (startTime <= now) {
    return "started";
  }

  if (!Number.isFinite(event.availableSeats)) {
    return "unavailable";
  }

  if (event.availableSeats <= 0) {
    return "sold-out";
  }

  return "available";
}