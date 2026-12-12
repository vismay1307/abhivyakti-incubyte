import {
  CalendarDays,
  MapPin,
  Ticket,
  UsersRound,
} from "lucide-react";

import type {
  Event,
} from "../../types/event.types";

import {
  useEventAvailability,
} from "../../hooks/useEventAvailability";

import {
  getEventAvailability,
} from "../../utils/event-availability";

interface EventCardProps {
  event: Event;
  onBook?: (event: Event) => void;
}

export function EventCard({
  event,
  onBook,
}: EventCardProps) {
  const availability =
    useEventAvailability(event);

  const canBook =
    availability === "available" &&
    Boolean(onBook);

  const eventDate = new Date(
    event.eventDate
  );

  const isValidDate = Number.isFinite(
    eventDate.getTime()
  );

  const formattedDate = isValidDate
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
      }).format(eventDate)
    : "Date unavailable";

  const formattedPrice =
    event.ticketPrice === 0
      ? "Free"
      : new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        }).format(event.ticketPrice);

  const bookingLabels = {
    available: "Book Tickets",
    "sold-out": "Sold Out",
    started: "Event Started",
    unavailable: "Unavailable",
  };

  function handleBook() {
    // Recheck availability at the moment of clicking.
    if (
      getEventAvailability(event) === "available"
    ) {
      onBook?.(event);
    }
  }

  return (
    <article
      className="
        flex h-full min-w-0 flex-col
        rounded-xl border border-border
        bg-card p-5
        transition-colors
        hover:border-border-hover
        sm:p-6
      "
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="
            max-w-full break-words
            rounded-md bg-secondary
            px-3 py-1 text-xs font-medium
            text-secondary-foreground
          "
        >
          {event.category}
        </span>

        <span className="max-w-full break-all text-xs text-muted-foreground">
          {event.eventCode}
        </span>
      </div>

      <h2 className="mt-5 break-words text-xl font-semibold text-card-foreground">
        {event.name}
      </h2>

      <div className="mt-4 space-y-3 text-sm text-muted-foreground">
        <div className="flex items-start gap-2">
          <MapPin
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />

          <span className="min-w-0 break-words">
            {event.venue}
          </span>
        </div>

        <div className="flex items-start gap-2">
          <CalendarDays
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />

          {isValidDate ? (
            <time dateTime={event.eventDate}>
              {formattedDate} IST
            </time>
          ) : (
            <span>Date unavailable</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <UsersRound
            aria-hidden="true"
            className="size-4 shrink-0"
          />

          <span
            className={
              availability === "available"
                ? "text-success"
                : "text-muted-foreground"
            }
          >
            {Math.max(0, event.availableSeats)}{" "}
            {event.availableSeats === 1
              ? "seat"
              : "seats"}{" "}
            available
          </span>
        </div>
      </div>

      <div className="mt-auto pt-6">
        <div className="border-t border-border-subtle pt-5">
          <div className="mb-4">
            <p className="text-xs text-muted-foreground">
              Ticket price
            </p>

            <p className="mt-1 break-words text-2xl font-semibold">
              {formattedPrice}
            </p>
          </div>

          <button
            type="button"
            disabled={!canBook}
            onClick={handleBook}
            className="
              flex min-h-11 w-full
              items-center justify-center gap-2
              rounded-lg bg-primary px-4 py-3
              text-sm font-semibold
              text-primary-foreground
              transition-colors
              hover:bg-primary-hover
              disabled:cursor-not-allowed
              disabled:bg-muted
              disabled:text-muted-foreground
              focus-visible:outline-2
              focus-visible:outline-ring
            "
          >
            <Ticket
              aria-hidden="true"
              className="size-4"
            />

            {bookingLabels[availability]}
          </button>
        </div>
      </div>
    </article>
  );
}