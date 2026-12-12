import {
  CalendarDays,
  Clock,
  MapPin,
  Ticket,
} from "lucide-react";

import type { BookingHistory } from "../../types/booking.types";

import { formatBookingPrice } from "../../utils/booking-price";

import { getCancellationEligibility } from "../../utils/booking-availability";

import { useEventAvailability } from "../../hooks/useEventAvailability";

interface BookingCardProps {
  booking: BookingHistory;

  onCancel?: (booking: BookingHistory) => void;

  isCancelling?: boolean;
}

const dateFormatter = new Intl.DateTimeFormat(
  "en-GB",
  {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }
);

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return `${dateFormatter.format(date)} IST`;
}

export function BookingCard({
  booking,
  onCancel,
  isCancelling = false,
}: BookingCardProps) {
  const isCancelled =
    booking.status === "cancelled";

  // Reuse the existing event availability hook
  // to update the card when the event starts.
  const availability = useEventAvailability({
    eventDate: booking.event.eventDate,
    availableSeats: 1,
  });

  const eligibility =
    getCancellationEligibility(booking);

  const canCancel =
    eligibility === "eligible" &&
    availability === "available" &&
    Boolean(onCancel) &&
    !isCancelling;

  const cancellationLabel =
    isCancelling
      ? "Cancelling..."
      : eligibility === "started"
        ? "Event Started"
        : eligibility === "unavailable"
          ? "Cancellation Unavailable"
          : "Cancel Booking";

  function handleCancel() {
    if (
      !canCancel ||
      getCancellationEligibility(booking) !==
        "eligible"
    ) {
      return;
    }

    onCancel?.(booking);
  }

  return (
    <article
      className="
        flex min-w-0 flex-col gap-5
        rounded-xl border border-border
        bg-card p-5 sm:p-6
      "
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-medium text-accent-foreground">
            {booking.event.category}
          </p>

          <h2 className="wrap-break-word text-lg font-semibold">
            {booking.event.name}
          </h2>
        </div>

        <span
          className={`
            rounded-full px-3 py-1
            text-xs font-medium
            ${
              isCancelled
                ? "bg-muted text-muted-foreground"
                : "bg-success/10 text-success"
            }
          `}
        >
          {isCancelled ? "Cancelled" : "Confirmed"}
        </span>
      </div>

      <div className="space-y-3 text-sm text-muted-foreground">
        <div className="flex items-start gap-2">
          <MapPin
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />

          <span className="wrap-break-word">
            {booking.event.venue}
          </span>
        </div>

        <div className="flex items-start gap-2">
          <CalendarDays
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />

          <span>
            {formatDate(booking.event.eventDate)}
          </span>
        </div>

        <div className="flex items-start gap-2">
          <Clock
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />

          <span>
            Booked on {formatDate(booking.bookingDate)}
          </span>
        </div>
      </div>

      <div className="mt-auto space-y-4 border-t border-border-subtle pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <Ticket size={17} aria-hidden="true" />

            <span>
              {booking.tickets}{" "}
              {booking.tickets === 1
                ? "ticket"
                : "tickets"}
            </span>
          </div>

          <div className="text-right">
            <p className="text-xs text-muted-foreground">
              Total amount
            </p>

            <p className="wrap-break-word font-semibold">
              {formatBookingPrice(booking.totalPrice)}
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Booking ID
          </p>

          <p className="wrap-break-word text-xs">
            {booking.id}
          </p>
        </div>

        {isCancelled && booking.cancelledAt && (
          <p className="text-xs text-muted-foreground">
            Cancelled on{" "}
            {formatDate(booking.cancelledAt)}
          </p>
        )}

        {!isCancelled && (
          <button
            type="button"
            disabled={!canCancel}
            onClick={handleCancel}
            className="
              min-h-10 w-full rounded-lg
              border border-destructive/40
              px-4 py-2 text-sm font-medium
              text-destructive
              transition-colors
              hover:bg-destructive/10
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-ring
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            {cancellationLabel}
          </button>
        )}
      </div>
    </article>
  );
}