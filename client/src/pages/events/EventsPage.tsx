import { useState } from "react";

import {
  CircleAlert,
  RefreshCw,
} from "lucide-react";

import {
  useEvents,
  useSearchEvents,
} from "../../hooks/useEvents";

import {
  BookingDialog,
} from "../../components/bookings/BookingDialog";

import type {
  Event,
  EventSearchFilters,
} from "../../types/event.types";

import {
  EventCard,
} from "../../components/events/EventCard";

import {
  EventFilters,
} from "../../components/events/EventFilters";

import {
  EventsLoading,
  EventsError,
  EventsEmpty,
} from "../../components/events/EventListStates";

import {
  getApiErrorMessage,
} from "../../utils/api-error";


export function EventsPage() {
  const [filters, setFilters] =
    useState<EventSearchFilters>({});
const [selectedEvent, setSelectedEvent] =
  useState<Event | null>(null);
  const hasFilters =
    Object.keys(filters).length > 0;

  // Only one query is enabled at a time.
  const upcomingQuery =
    useEvents(!hasFilters);

  const searchQuery = useSearchEvents(
    filters,
    hasFilters
  );

  const activeQuery = hasFilters
    ? searchQuery
    : upcomingQuery;

  const {
    data,
    isPending,
    isError,
    error,
    isFetching,
    refetch,
  } = activeQuery;

  const events = data ?? [];
const bookingEvent = selectedEvent
  ? events.find(
      (event) => event.id === selectedEvent.id
    ) ?? {
      ...selectedEvent,
      availableSeats: 0,
    }
  : null;
  const hasData = data !== undefined;

  const isInitialError =
    isError && !hasData;

  const isBackgroundError =
    isError && hasData;

  return (
    <section
      className="
        mx-auto w-full max-w-7xl
        px-4 py-8
        sm:px-6 sm:py-10
        lg:px-8
      "
    >
      {/* Page heading */}
      <header className="mb-8">
        <h1
          className="
            text-3xl font-semibold
            tracking-tight sm:text-4xl
          "
        >
          Discover Events
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Explore upcoming events and book your
          next experience.
        </p>
      </header>

      {/* Search and filters */}
      <EventFilters onApply={setFilters} />

      {/* Initial loading */}
      {isPending && <EventsLoading />}

      {/* Initial request failure */}
      {isInitialError && (
        <EventsError
          message={getApiErrorMessage(error)}
          isFetching={isFetching}
          onRetry={() => void refetch()}
        />
      )}

      {/* Preserve existing results during background refresh */}
      {hasData && (
        <>
          <div
            className="
              mb-5 flex flex-wrap
              items-center justify-between gap-3
            "
          >
            <p
              aria-live="polite"
              className="text-sm text-muted-foreground"
            >
              {events.length}{" "}
              {hasFilters
                ? "matching"
                : "upcoming"}{" "}
              {events.length === 1
                ? "event"
                : "events"}
            </p>

            <button
              type="button"
              aria-label="Refresh events"
              disabled={isFetching}
              onClick={() => void refetch()}
              className="
                flex min-h-10 items-center
                justify-center gap-2
                rounded-lg border border-border
                px-3 py-2 text-sm font-medium
                hover:bg-muted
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

              {isFetching
                ? "Refreshing..."
                : "Refresh"}
            </button>
          </div>

          {/* Background refresh failure */}
          {isBackgroundError && (
            <div
              role="alert"
              className="
                mb-5 flex items-start gap-3
                rounded-lg border border-border
                bg-card p-4
              "
            >
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-destructive"
              />

              <div>
                <p className="text-sm font-medium">
                  Unable to refresh events
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Showing previously loaded events.
                  Please try refreshing again.
                </p>
              </div>
            </div>
          )}

          {/* Empty results */}
          {events.length === 0 ? (
            <EventsEmpty
              hasFilters={hasFilters}
            />
          ) : (
            /* Responsive event cards */
            <div
              className="
                grid grid-cols-1 gap-5
                sm:grid-cols-2
                xl:grid-cols-3 lg:gap-6
              "
            >
              {events.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onBook={setSelectedEvent}
                />
              ))}
            </div>
          )}
        </>
      )}
      {bookingEvent && (
  <BookingDialog
    key={bookingEvent.id}
    event={bookingEvent}
    onClose={() => setSelectedEvent(null)}
  />
)}
    </section>
  );
}