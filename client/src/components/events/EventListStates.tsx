import {
  CalendarDays,
  CircleAlert,
  RefreshCw,
  SearchX,
} from "lucide-react";

export function EventsLoading() {
  return (
    <div role="status" aria-busy="true">
      <p className="sr-only">
        Loading events...
      </p>

      <div
        aria-hidden="true"
        className="
          grid grid-cols-1 gap-5
          sm:grid-cols-2 xl:grid-cols-3
          lg:gap-6
        "
      >
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            data-testid="event-skeleton"
            className="
              rounded-xl border border-border
              bg-card p-6
              motion-safe:animate-pulse
            "
          >
            <div className="flex justify-between gap-3">
              <div className="h-6 w-24 rounded-md bg-muted" />

              <div className="h-5 w-16 rounded-md bg-muted" />
            </div>

            <div className="mt-5 h-7 w-3/4 rounded-md bg-muted" />

            <div className="mt-5 space-y-3">
              <div className="h-4 w-2/3 rounded bg-muted" />

              <div className="h-4 w-3/4 rounded bg-muted" />

              <div className="h-4 w-1/2 rounded bg-muted" />
            </div>

            <div className="mt-6 border-t border-border-subtle pt-5">
              <div className="h-4 w-20 rounded bg-muted" />

              <div className="mt-2 h-7 w-24 rounded bg-muted" />

              <div className="mt-4 h-11 w-full rounded-lg bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface EventsErrorProps {
  message: string;
  onRetry: () => void;
  isFetching?: boolean;
}

export function EventsError({
  message,
  onRetry,
  isFetching = false,
}: EventsErrorProps) {
  return (
    <div
      role="alert"
      className="
        flex min-h-64 flex-col
        items-center justify-center
        rounded-xl border border-border
        bg-card p-8 text-center
      "
    >
      <CircleAlert
        aria-hidden="true"
        className="mb-4 size-10 text-destructive"
      />

      <h2 className="text-lg font-semibold">
        Unable to load events
      </h2>

      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        {message}
      </p>

      <button
        type="button"
        disabled={isFetching}
        onClick={onRetry}
        className="
          mt-5 flex min-h-11 items-center
          justify-center gap-2
          rounded-lg bg-primary
          px-5 py-3 text-sm font-semibold
          text-primary-foreground
          hover:bg-primary-hover
          disabled:opacity-60
        "
      >
        <RefreshCw
          aria-hidden="true"
          className={`size-4 ${
            isFetching
              ? "motion-safe:animate-spin"
              : ""
          }`}
        />

        Retry
      </button>
    </div>
  );
}

interface EventsEmptyProps {
  hasFilters: boolean;
}

export function EventsEmpty({
  hasFilters,
}: EventsEmptyProps) {
  const EmptyIcon = hasFilters
    ? SearchX
    : CalendarDays;

  return (
    <div
      className="
        flex min-h-64 flex-col
        items-center justify-center
        rounded-xl border border-dashed
        border-border bg-card
        p-8 text-center
      "
    >
      <EmptyIcon
        aria-hidden="true"
        className="mb-4 size-10 text-muted-foreground"
      />

      <h2 className="text-lg font-semibold">
        {hasFilters
          ? "No matching events"
          : "No upcoming events"}
      </h2>

      <p className="mt-2 text-sm text-muted-foreground">
        {hasFilters
          ? "Try changing or clearing your filters."
          : "Check back later for new events."}
      </p>
    </div>
  );
}