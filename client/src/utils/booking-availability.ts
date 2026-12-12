import type { BookingHistory } from "../types/booking.types";

export type CancellationEligibility =
  | "eligible"
  | "cancelled"
  | "started"
  | "unavailable";

export function getCancellationEligibility(
  booking: BookingHistory,
  now = Date.now()
): CancellationEligibility {
  if (booking.status === "cancelled") {
    return "cancelled";
  }

  if (booking.status !== "confirmed") {
    return "unavailable";
  }

  const eventStartTime = Date.parse(
    booking.event.eventDate
  );

  if (!Number.isFinite(eventStartTime)) {
    return "unavailable";
  }

  if (eventStartTime <= now) {
    return "started";
  }

  return "eligible";
}