import {
  CalendarDays,
  MapPin,
  Ticket,
  UsersRound,
} from "lucide-react";

import type {
  Event,
} from "../../types/event.types";

interface EventCardProps {
  event: Event;
  onBook?: (event: Event) => void;
}

export function EventCard({
  event,
  onBook,
}: EventCardProps) {
  const isSoldOut =
    event.availableSeats <= 0;

  const isStarted =
    new Date(event.eventDate).getTime() <=
    // eslint-disable-next-line react-hooks/purity
    Date.now();

  const canBook =
    !isSoldOut &&
    !isStarted &&
    Boolean(onBook);

  const formattedDate =
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }).format(new Date(event.eventDate));

  const formattedPrice =
    event.ticketPrice === 0
      ? "Free"
      : new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        }).format(event.ticketPrice);

  const bookingLabel = isStarted
    ? "Event Started"
    : isSoldOut
      ? "Sold Out"
      : "Book Tickets";

  return (
    <article
      className="
        flex h-full flex-col
        rounded-xl border border-border
        bg-card p-5
        transition-colors
        hover:border-border-hover
        sm:p-6
      "
    >
      {/* Category and event code */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="
            rounded-md bg-secondary
            px-3 py-1 text-xs font-medium
            text-secondary-foreground
          "
        >
          {event.category}
        </span>

        <span className="text-xs text-muted-foreground">
          {event.eventCode}
        </span>
      </div>

      {/* Event name */}
      <h2
        className="
          mt-5 break-words
          text-xl font-semibold
          text-card-foreground
        "
      >
        {event.name}
      </h2>

      {/* Event information */}
      <div className="mt-4 space-y-3 text-sm text-muted-foreground">
        <div className="flex items-start gap-2">
          <MapPin
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />

          <span className="break-words">
            {event.venue}
          </span>
        </div>

        <div className="flex items-start gap-2">
          <CalendarDays
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />

          <time dateTime={event.eventDate}>
            {formattedDate} IST
          </time>
        </div>

        <div className="flex items-center gap-2">
          <UsersRound
            aria-hidden="true"
            className="size-4 shrink-0"
          />

          <span
            className={
              isSoldOut
                ? "text-destructive"
                : "text-success"
            }
          >
            {event.availableSeats}{" "}
            {event.availableSeats === 1
              ? "seat"
              : "seats"}{" "}
            available
          </span>
        </div>
      </div>

      {/* Price and booking action */}
      <div className="mt-auto pt-6">
        <div className="border-t border-border-subtle pt-5">
          <div className="mb-4">
            <p className="text-xs text-muted-foreground">
              Ticket price
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {formattedPrice}
            </p>
          </div>

          <button
            type="button"
            disabled={!canBook}
            onClick={() => onBook?.(event)}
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

            {bookingLabel}
          </button>
        </div>
      </div>
    </article>
  );
}