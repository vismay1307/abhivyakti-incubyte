import {
  CalendarDays,
  CircleAlert,
  LoaderCircle,
  RefreshCw,
  SearchX,
} from "lucide-react";

import { useState } from "react";

import {
  useEvents,
  useSearchEvents,
} from "../../hooks/useEvents";

import {
  EventFilters,
} from "../../components/events/EventFilters";

import {
  EventCard,
} from "../../components/events/EventCard";

import type {
  EventSearchFilters,
} from "../../types/event.types";

import {
  getApiErrorMessage,
} from "../../utils/api-error";

export function EventsPage() {
  // Store the currently applied filters.
  const [filters, setFilters] =
    useState<EventSearchFilters>({});

  // Check whether any filters are applied.
  const hasFilters =
    Object.keys(filters).length > 0;

  // Fetch upcoming events when no filters are applied.
  const upcomingQuery = useEvents(!hasFilters);

  // Fetch search results when filters are applied.
  const searchQuery = useSearchEvents(
    filters,
    hasFilters
  );

  // Select the currently active query.
  const activeQuery = hasFilters
    ? searchQuery
    : upcomingQuery;

  const {
    data: events = [],
    isPending,
    isError,
    error,
    isFetching,
    refetch,
  } = activeQuery;

  const EmptyIcon = hasFilters
    ? SearchX
    : CalendarDays;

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

        <p
          className="
            mt-3 text-sm leading-relaxed
            text-muted-foreground sm:text-base
          "
        >
          Explore upcoming events and book your
          next experience.
        </p>
      </header>

      {/* Search and filters */}
      <EventFilters onApply={setFilters} />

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
            className="
              size-8 animate-spin
              text-muted-foreground
            "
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

          <p
            className="
              mt-2 max-w-md text-sm
              text-muted-foreground
            "
          >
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
          {/* Event count */}
          <div className="mb-5">
            <p
              aria-live="polite"
              className="text-sm text-muted-foreground"
            >
              {events.length}{" "}
              {hasFilters ? "matching" : "upcoming"}{" "}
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
              <EmptyIcon
                aria-hidden="true"
                className="
                  mb-4 size-10
                  text-muted-foreground
                "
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