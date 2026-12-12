import {
  CalendarDays,
  Ticket,
  CircleCheck,
  TicketX,
  Plus,
  ArrowRight,
  CircleAlert,
} from "lucide-react";

import { Link } from "react-router-dom";

import { useEvents } from "../../hooks/useEvents";

import {
  EventsLoading,
  EventsError,
} from "../../components/events/EventListStates";

import { getApiErrorMessage } from "../../utils/api-error";

const dateFormatter = new Intl.DateTimeFormat(
  "en-GB",
  {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }
);

export function AdminDashboardPage() {
  const query = useEvents();

  const events = query.data ?? [];
  const hasData = query.data !== undefined;

  const totalSeats = events.reduce(
    (total, event) => total + event.availableSeats,
    0
  );

  const availableEvents = events.filter(
    (event) => event.availableSeats > 0
  ).length;

  const soldOutEvents = events.filter(
    (event) => event.availableSeats === 0
  ).length;

  const nextEvents = [...events]
    .sort(
      (first, second) =>
        new Date(first.eventDate).getTime() -
        new Date(second.eventDate).getTime()
    )
    .slice(0, 5);

  const statistics = [
    {
      label: "Upcoming events",
      value: events.length,
      icon: CalendarDays,
    },
    {
      label: "Available seats",
      value: totalSeats,
      icon: Ticket,
    },
    {
      label: "Events with seats",
      value: availableEvents,
      icon: CircleCheck,
    },
    {
      label: "Sold out events",
      value: soldOutEvents,
      icon: TicketX,
    },
  ];

  return (
    <section className="mx-auto max-w-7xl space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Admin Dashboard
        </h1>

        <p className="text-sm text-muted-foreground">
          Overview of your upcoming events and ticket inventory.
        </p>
      </header>

      {query.isPending && <EventsLoading />}

      {query.isError && !hasData && (
        <EventsError
          message={getApiErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
          isFetching={query.isFetching}
        />
      )}

      {query.isError && hasData && (
        <div
          role="alert"
          className="
            flex items-center gap-3 rounded-lg
            border bg-card p-4 text-sm
          "
        >
          <CircleAlert
            size={18}
            className="shrink-0 text-destructive"
          />

          <p className="flex-1">
            Unable to refresh events. Showing previously loaded data.
          </p>

          <button
            type="button"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
            className="font-medium underline"
          >
            Retry
          </button>
        </div>
      )}

      {hasData && (
        <section
          aria-label="Dashboard statistics"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {statistics.map((stat) => (
            <div
              key={stat.label}
              className="space-y-4 rounded-xl border bg-card p-5"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-accent-soft">
                <stat.icon
                  size={20}
                  className="text-accent-foreground"
                  aria-hidden="true"
                />
              </div>

              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  {stat.label}
                </p>

                <p className="wrap-break-word text-3xl font-semibold">
                  {stat.value.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Quick actions
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/admin/events/create"
            className="
              flex items-center gap-3 rounded-xl
              border border-primary-border bg-primary
              p-5 font-medium text-primary-foreground
              hover:bg-primary-hover
            "
          >
            <Plus size={22} aria-hidden="true" />

            <span className="flex-1">Create Event</span>

            <ArrowRight size={18} aria-hidden="true" />
          </Link>

          <Link
            to="/admin/events"
            className="
              flex items-center gap-3 rounded-xl
              border bg-card p-5 font-medium
              hover:bg-accent-soft
            "
          >
            <CalendarDays size={22} aria-hidden="true" />

            <span className="flex-1">Manage Events</span>

            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {hasData && (
        <section className="space-y-4 rounded-xl border bg-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">
            Next upcoming events
          </h2>

          {nextEvents.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No upcoming events
            </p>
          ) : (
            <ul
              aria-label="Next upcoming events"
              className="divide-y divide-border-subtle"
            >
              {nextEvents.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0 space-y-1">
                    <Link
                      to={`/admin/events/${event.id}/edit`}
                      className="
                        wrap-break-word font-medium
                        hover:underline
                      "
                    >
                      {event.name}
                    </Link>

                    <p className="text-xs text-muted-foreground">
                      {dateFormatter.format(
                        new Date(event.eventDate)
                      )}
                      {" · "}
                      {event.venue}
                    </p>
                  </div>

                  <span
                    className={
                      event.availableSeats === 0
                        ? "text-sm text-destructive"
                        : "text-sm text-muted-foreground"
                    }
                  >
                    {event.availableSeats === 0
                      ? "Sold Out"
                      : `${event.availableSeats} seats`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </section>
  );
}