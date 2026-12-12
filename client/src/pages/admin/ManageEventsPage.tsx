import { useState } from "react";

import {
  CircleAlert,
  CircleCheck,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";

import {
  useEvents,
  useSearchEvents,
} from "../../hooks/useEvents";

import { EventFilters } from "../../components/events/EventFilters";

import {
  EventsLoading,
  EventsError,
  EventsEmpty,
} from "../../components/events/EventListStates";

import { AdminEventCard } from "../../components/admin/AdminEventCard";
import { DeleteEventDialog } from "../../components/admin/DeleteEventDialog";
import { AddSeatsDialog } from "../../components/admin/AddSeatsDialog";

import type {
  Event,
  EventSearchFilters,
} from "../../types/event.types";

import { getApiErrorMessage } from "../../utils/api-error";

type AdminAction = {
  type: "delete" | "add-seats";
  event: Event;
};

export function ManageEventsPage() {
  const location = useLocation();

  const [filters, setFilters] =
    useState<EventSearchFilters>({});

  const [action, setAction] =
    useState<AdminAction | null>(null);

  const [successMessage, setSuccessMessage] = useState(
    () =>
      typeof location.state?.message === "string"
        ? location.state.message
        : ""
  );

  const hasFilters =
    Object.keys(filters).length > 0;

  const upcomingQuery = useEvents(!hasFilters);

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
    isFetching,
    error,
    refetch,
  } = activeQuery;

  const events = data ?? [];
  const hasData = data !== undefined;

  const totalSeats = events.reduce(
    (total, event) => total + event.availableSeats,
    0
  );

  const soldOutCount = events.filter(
    (event) => event.availableSeats === 0
  ).length;

  const summary = [
    {
      label: hasFilters
        ? "Matching events"
        : "Upcoming events",
      value: events.length,
    },
    {
      label: "Available seats",
      value: totalSeats,
    },
    {
      label: "Sold out events",
      value: soldOutCount,
    },
  ];

  const countLabel = hasFilters
    ? "matching"
    : "upcoming";

  // Use the latest inventory when available.
  const selectedEvent = action
    ? events.find(
        (event) => event.id === action.event.id
      ) ?? action.event
    : null;

  function openAction(
    type: AdminAction["type"],
    event: Event
  ) {
    setSuccessMessage("");
    setAction({ type, event });
  }

  function completeAction(message: string) {
    setAction(null);
    setSuccessMessage(message);
  }

  return (
    <section className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Manage Events
          </h1>

          <p className="text-sm text-muted-foreground">
            Create, update and manage your upcoming events.
          </p>
        </div>

        <Link
          to="/admin/events/create"
          className="
            inline-flex min-h-11 items-center
            justify-center gap-2 rounded-lg
            border border-primary-border bg-primary
            px-4 py-3 text-sm font-semibold
            text-primary-foreground hover:bg-primary-hover
          "
        >
          <Plus size={18} aria-hidden="true" />
          Create Event
        </Link>
      </header>

      {successMessage && (
        <div
          role="status"
          className="
            flex items-center gap-3 rounded-lg
            border border-success/30 bg-card p-4
          "
        >
          <CircleCheck
            size={20}
            className="shrink-0 text-success"
            aria-hidden="true"
          />

          <p className="flex-1 text-sm">
            {successMessage}
          </p>

          <button
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSuccessMessage("")}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {hasData && (
        <section
          aria-label="Event summary"
          className="grid gap-3 sm:grid-cols-3"
        >
          {summary.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border bg-card p-5"
            >
              <p className="text-sm text-muted-foreground">
                {item.label}
              </p>

              <p className="mt-2 wrap-break-word text-2xl font-semibold">
                {item.value.toLocaleString("en-IN")}
              </p>
            </div>
          ))}
        </section>
      )}

      <EventFilters onApply={setFilters} />

      {isPending && <EventsLoading />}

      {isError && !hasData && (
        <EventsError
          message={getApiErrorMessage(
            error,
            "Unable to load events."
          )}
          onRetry={() => void refetch()}
          isFetching={isFetching}
        />
      )}

      {hasData && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {events.length} {countLabel}{" "}
              {events.length === 1 ? "event" : "events"}
            </p>

            <button
              type="button"
              aria-label="Refresh events"
              disabled={isFetching}
              onClick={() => void refetch()}
              className="
                inline-flex min-h-10 items-center gap-2
                rounded-lg border bg-card px-4 py-2
                text-sm hover:bg-accent-soft
                disabled:opacity-50
              "
            >
              <RefreshCw
                size={16}
                aria-hidden="true"
                className={
                  isFetching ? "animate-spin" : ""
                }
              />

              Refresh
            </button>
          </div>

          {isError && (
            <div
              role="alert"
              className="
                flex items-start gap-3 rounded-lg
                border bg-card p-4 text-sm
              "
            >
              <CircleAlert
                size={18}
                className="shrink-0 text-destructive"
                aria-hidden="true"
              />

              <div>
                <p className="font-medium">
                  Unable to refresh events
                </p>

                <p className="mt-1 text-muted-foreground">
                  Showing previously loaded events.
                </p>
              </div>
            </div>
          )}

          {events.length === 0 ? (
            <EventsEmpty hasFilters={hasFilters} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {events.map((event) => (
                <AdminEventCard
                  key={event.id}
                  event={event}
                  onDelete={(event) =>
                    openAction("delete", event)
                  }
                  onAddSeats={(event) =>
                    openAction("add-seats", event)
                  }
                  isPending={action !== null}
                />
              ))}
            </div>
          )}
        </>
      )}

      {action?.type === "delete" && selectedEvent && (
        <DeleteEventDialog
          key={selectedEvent.id}
          event={selectedEvent}
          onClose={() => setAction(null)}
          onSuccess={() =>
            completeAction("Event deleted successfully.")
          }
        />
      )}

      {action?.type === "add-seats" && selectedEvent && (
        <AddSeatsDialog
          key={selectedEvent.id}
          event={selectedEvent}
          onClose={() => setAction(null)}
          onSuccess={() =>
            completeAction("Seats added successfully.")
          }
        />
      )}
    </section>
  );
}