import {
  CalendarDays,
  CircleAlert,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  useEvents,
} from "../../hooks/useEvents";

import {
  EventCard,
} from "../../components/events/EventCard";

import {
  getApiErrorMessage,
} from "../../utils/api-error";

export function EventsPage() {
  const {
    data: events = [],
    isPending,
    isError,
    error,
    isFetching,
    refetch,
  } = useEvents();

  return (
    <section
      className="
        mx-auto w-full max-w-7xl
        px-4 py-8
        sm:px-6 sm:py-10
        lg:px-8
      "
    >
      {/* Page header */}
      <header className="mb-8">
        <h1
          className="
            text-3xl font-semibold
            tracking-tight
            sm:text-4xl
          "
        >
          Discover Events
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Explore upcoming events and book your
          next experience.
        </p>
      </header>

      {/* Search and filters will be added in Phase 3.4 */}

      {/* Loading state */}
      {isPending && (
        <div
          role="status"
          className="
            flex min-h-64 flex-col
            items-center justify-center gap-3
            rounded-xl border border-border
            bg-card p-8
          "
        >
          <LoaderCircle
            aria-hidden="true"
            className="size-8 animate-spin text-muted-foreground"
          />

          <p className="text-sm text-muted-foreground">
            Loading events...
          </p>
        </div>
      )}

      {/* Error state */}
      {isError && (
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
            {getApiErrorMessage(error)}
          </p>

          <button
            type="button"
            disabled={isFetching}
            onClick={() => void refetch()}
            className="
              mt-5 flex items-center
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
                isFetching ? "animate-spin" : ""
              }`}
            />

            Retry
          </button>
        </div>
      )}

      {/* Successful response */}
      {!isPending && !isError && (
        <>
          <div className="mb-5">
            <p className="text-sm text-muted-foreground">
              {events.length} upcoming{" "}
              {events.length === 1
                ? "event"
                : "events"}
            </p>
          </div>

          {/* Empty state */}
          {events.length === 0 ? (
            <div
              className="
                flex min-h-64 flex-col
                items-center justify-center
                rounded-xl border border-dashed
                border-border bg-card
                p-8 text-center
              "
            >
              <CalendarDays
                aria-hidden="true"
                className="mb-4 size-10 text-muted-foreground"
              />

              <h2 className="text-lg font-semibold">
                No upcoming events
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Check back later for new events.
              </p>
            </div>
          ) : (
            /* Responsive events grid */
            <div
              className="
                grid grid-cols-1 gap-5
                sm:grid-cols-2
                xl:grid-cols-3
                lg:gap-6
              "
            >
              {events.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}