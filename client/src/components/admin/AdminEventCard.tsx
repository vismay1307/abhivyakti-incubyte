import {
  CalendarDays,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { Link } from "react-router-dom";

import type { Event } from "../../types/event.types";

import { useEventAvailability } from "../../hooks/useEventAvailability";

interface AdminEventCardProps {
  event: Event;

  onDelete?: (event: Event) => void;

  onAddSeats?: (event: Event) => void;

  isPending?: boolean;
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

const priceFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }
);

function formatEventDate(value: string) {
  const date = new Date(value);

  return Number.isFinite(date.getTime())
    ? `${dateFormatter.format(date)} IST`
    : "Date unavailable";
}

export function AdminEventCard({
  event,
  onDelete,
  onAddSeats,
  isPending = false,
}: AdminEventCardProps) {
  const availability = useEventAvailability(event);

  const statusLabels = {
    available: "Available",
    "sold-out": "Sold Out",
    started: "Event Started",
    unavailable: "Unavailable",
  };

  const status = statusLabels[availability];

  const actionClass = `
    inline-flex min-h-9 items-center
    justify-center gap-2 rounded-lg
    border border-border px-3 py-2
    text-xs font-medium
    transition-colors
    hover:bg-accent-soft
    disabled:cursor-not-allowed
    disabled:opacity-50
  `;

  return (
    <article
      className="
        flex min-w-0 flex-col gap-5
        rounded-xl border border-border
        bg-card p-5
      "
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-medium text-accent-foreground">
            {event.category}
          </p>

          <h2 className="wrap-break-word text-lg font-semibold">
            {event.name}
          </h2>

          <p className="wrap-break-word text-xs text-muted-foreground">
            {event.eventCode}
          </p>
        </div>

        <span
          className={`
            rounded-full px-3 py-1 text-xs font-medium
            ${
              availability === "available"
                ? "bg-success/10 text-success"
                : availability === "sold-out"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-muted text-muted-foreground"
            }
          `}
        >
          {status}
        </span>
      </div>

      <div className="space-y-3 text-sm text-muted-foreground">
        <div className="flex items-start gap-2">
          <MapPin
            size={16}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />

          <span className="wrap-break-word">
            {event.venue}
          </span>
        </div>

        <div className="flex items-start gap-2">
          <CalendarDays
            size={16}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />

          <span>
            {formatEventDate(event.eventDate)}
          </span>
        </div>
      </div>

      <div className="mt-auto space-y-4 border-t border-border-subtle pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">
            {event.availableSeats}{" "}
            {event.availableSeats === 1
              ? "seat available"
              : "seats available"}
          </span>

          <span className="font-semibold">
            {event.ticketPrice === 0
              ? "Free"
              : priceFormatter.format(event.ticketPrice)}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={`/admin/events/${event.id}/edit`}
            className={actionClass}
          >
            <Pencil size={14} aria-hidden="true" />
            Edit
          </Link>

          <button
            type="button"
            disabled={!onAddSeats || isPending}
            onClick={() => onAddSeats?.(event)}
            className={actionClass}
          >
            <Plus size={14} aria-hidden="true" />
            Add Seats
          </button>

          <button
            type="button"
            disabled={!onDelete || isPending}
            onClick={() => onDelete?.(event)}
            className={`${actionClass} text-destructive`}
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}