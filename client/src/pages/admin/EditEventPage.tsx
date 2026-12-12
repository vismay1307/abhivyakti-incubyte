import { useState } from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import { useEvents } from "../../hooks/useEvents";
import { useUpdateEvent } from "../../hooks/useAdminEvents";

import { EventForm } from "../../components/admin/EventForm";

import {
  EventsLoading,
  EventsError,
} from "../../components/events/EventListStates";

import {
  toEventFormValues,
  type EventFormData,
} from "../../schemas/admin-event.schema";

import { getEventChanges } from "../../utils/event-update";

import {
  getApiErrorMessage,
  getHttpStatus,
} from "../../utils/api-error";

import type { Event } from "../../types/event.types";

function EditEventForm({ event }: { event: Event }) {
  const navigate = useNavigate();
  const mutation = useUpdateEvent();

  // Preserve the original form snapshot even if
  // TanStack Query refreshes event inventory.
  const [initialValues] = useState(
    () => toEventFormValues(event)
  );

  const [notice, setNotice] = useState("");

  const status = getHttpStatus(mutation.error);

  const hasUnknownOutcome =
    mutation.isError &&
    (status === undefined || status >= 500);

  const errorMessage = mutation.isError
    ? hasUnknownOutcome
      ? "Update status could not be confirmed. Return to Manage Events and verify the current details."
      : getApiErrorMessage(
          mutation.error,
          "Unable to update event."
        )
    : undefined;

  async function handleUpdate(data: EventFormData) {
    const changes = getEventChanges(initialValues, data);

    if (Object.keys(changes).length === 0) {
      mutation.reset();
      setNotice("No changes to save.");
      return;
    }

    setNotice("");

    await mutation.mutateAsync({
      eventId: event.id,
      input: changes,
    });

    navigate("/admin/events", {
      replace: true,
      state: {
        message: "Event updated successfully.",
      },
    });
  }

  return (
    <div className="space-y-4">
      {notice && (
        <p
          role="status"
          className="rounded-lg border bg-card p-4 text-sm"
        >
          {notice}
        </p>
      )}

      <EventForm
        initialValues={initialValues}
        onSubmit={handleUpdate}
        onCancel={() => navigate("/admin/events")}
        isPending={mutation.isPending}
        errorMessage={errorMessage}
        submissionDisabled={hasUnknownOutcome}
        submitLabel="Save Changes"
        pendingLabel="Saving Changes..."
      />
    </div>
  );
}

export function EditEventPage() {
  const { id } = useParams<{ id: string }>();

  const query = useEvents();

  const event = query.data?.find(
    (item) => item.id === id
  );

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold sm:text-3xl">
          Edit Event
        </h1>

        <p className="text-sm text-muted-foreground">
          Update event details and ticket information.
        </p>
      </header>

      {query.isPending ? (
        <EventsLoading />
      ) : query.isError && !event ? (
        <EventsError
          message={getApiErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
          isFetching={query.isFetching}
        />
      ) : !event ? (
        <div className="space-y-4 rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold">
            Event not found
          </h2>

          <p className="text-sm text-muted-foreground">
            This event may have been deleted or is no longer upcoming.
          </p>

          <Link
            to="/admin/events"
            className="text-sm font-medium underline"
          >
            Back to Manage Events
          </Link>
        </div>
      ) : (
        <EditEventForm key={event.id} event={event} />
      )}
    </section>
  );
}