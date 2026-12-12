import {
  CircleAlert,
  RefreshCw,
  Ticket,
} from "lucide-react";

import { Link } from "react-router-dom";

export function BookingsLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      <span className="sr-only">
        Loading bookings...
      </span>

      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="
            h-72 animate-pulse rounded-xl
            border border-border bg-muted
            motion-reduce:animate-none
          "
        />
      ))}
    </div>
  );
}

interface BookingsErrorProps {
  message: string;
  onRetry: () => void;
  isFetching?: boolean;
}

export function BookingsError({
  message,
  onRetry,
  isFetching = false,
}: BookingsErrorProps) {
  return (
    <div
      role="alert"
      className="
        flex flex-col items-center gap-4
        rounded-xl border border-border
        bg-card px-6 py-12 text-center
      "
    >
      <CircleAlert
        size={32}
        className="text-destructive"
        aria-hidden="true"
      />

      <h2 className="text-lg font-semibold">
        Unable to load bookings
      </h2>

      <p className="max-w-md text-sm text-muted-foreground">
        {message}
      </p>

      <button
        type="button"
        onClick={onRetry}
        disabled={isFetching}
        className="
          inline-flex items-center gap-2
          rounded-lg border border-border
          px-4 py-2 text-sm font-medium
          hover:bg-accent-soft
          disabled:opacity-50
        "
      >
        <RefreshCw size={16} aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}

export function BookingsEmpty() {
  return (
    <div
      className="
        flex flex-col items-center gap-4
        rounded-xl border border-border
        bg-card px-6 py-14 text-center
      "
    >
      <Ticket
        size={40}
        className="text-muted-foreground"
        aria-hidden="true"
      />

      <h2 className="text-xl font-semibold">
        No bookings yet
      </h2>

      <p className="max-w-sm text-sm text-muted-foreground">
        Discover upcoming events and book your
        first ticket.
      </p>

      <Link
        to="/events"
        className="
          rounded-lg border border-primary-border
          bg-primary px-5 py-3 text-sm
          font-semibold text-primary-foreground
          hover:bg-primary-hover
        "
      >
        Explore Events
      </Link>
    </div>
  );
}