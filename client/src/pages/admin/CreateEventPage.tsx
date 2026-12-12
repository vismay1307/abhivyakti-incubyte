import { useNavigate } from "react-router-dom";

import { EventForm } from "../../components/admin/EventForm";
import { useCreateEvent } from "../../hooks/useAdminEvents";

import {
  toCreateEventRequest,
  type EventFormData,
} from "../../schemas/admin-event.schema";

import {
  getApiErrorMessage,
  getHttpStatus,
} from "../../utils/api-error";

export function CreateEventPage() {
  const navigate = useNavigate();
  const mutation = useCreateEvent();

  const status = getHttpStatus(mutation.error);

  const hasUnknownOutcome =
    mutation.isError &&
    (status === undefined || status >= 500);

  const errorMessage = mutation.isError
    ? hasUnknownOutcome
      ? "Creation status could not be confirmed. Return to Manage Events and verify before trying again."
      : getApiErrorMessage(
          mutation.error,
          "Unable to create event."
        )
    : undefined;

  async function handleCreate(data: EventFormData) {
    await mutation.mutateAsync(
      toCreateEventRequest(data)
    );

    navigate("/admin/events", {
      replace: true,
      state: {
        message: "Event created successfully.",
      },
    });
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold sm:text-3xl">
          Create Event
        </h1>

        <p className="text-sm text-muted-foreground">
          Add a new event and configure its ticket inventory.
        </p>
      </header>

      <EventForm
        onSubmit={handleCreate}
        onCancel={() => navigate("/admin/events")}
        isPending={mutation.isPending}
        errorMessage={errorMessage}
        submissionDisabled={hasUnknownOutcome}
        submitLabel="Create Event"
        pendingLabel="Creating Event..."
      />
    </section>
  );
}