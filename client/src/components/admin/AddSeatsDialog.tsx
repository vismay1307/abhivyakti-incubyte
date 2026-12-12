import { useEffect, useRef } from "react";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { useAddEventSeats } from "../../hooks/useAdminEvents";

import {
  addSeatsSchema,
  type AddSeatsFormData,
} from "../../schemas/admin-event.schema";

import { FormField } from "../ui/FormField";
import { FormError } from "../ui/FormError";
import { SubmitButton } from "../ui/SubmitButton";

import {
  getApiErrorMessage,
  getHttpStatus,
} from "../../utils/api-error";

import type { Event } from "../../types/event.types";

interface AddSeatsDialogProps {
  event: Event;
  onClose: () => void;
  onSuccess: (event: Event) => void;
}

const MAX_SEATS = 2147483647;

export function AddSeatsDialog({
  event,
  onClose,
  onSuccess,
}: AddSeatsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);

  const mutation = useAddEventSeats();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<AddSeatsFormData>({
    resolver: zodResolver(addSeatsSchema),
    defaultValues: {
      seats: 1,
    },
  });

  const seats = useWatch({
    control,
    name: "seats",
  });

  const pending = mutation.isPending || isSubmitting;

  const maximum = Math.max(
    0,
    MAX_SEATS - event.availableSeats
  );

  const validQuantity =
    Number.isInteger(seats) &&
    seats >= 1 &&
    seats <= maximum;

  const status = getHttpStatus(mutation.error);

  const hasUnknownOutcome =
    mutation.isError &&
    (status === undefined || status >= 500);

  const errorMessage = mutation.isError
    ? hasUnknownOutcome
      ? "Seat addition status could not be confirmed. Refresh inventory before attempting another addition."
      : getApiErrorMessage(
          mutation.error,
          "Unable to add seats."
        )
    : undefined;

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  function closeDialog() {
    if (!submitting.current && !pending) {
      onClose();
    }
  }

  async function submitSeats(data: AddSeatsFormData) {
    if (
      submitting.current ||
      mutation.isPending ||
      mutation.isSuccess ||
      hasUnknownOutcome
    ) {
      return;
    }

    if (data.seats > maximum) {
      setError("seats", {
        type: "manual",
        message:
          "Adding these seats would exceed the inventory limit.",
      });

      return;
    }

    submitting.current = true;

    try {
      const updatedEvent = await mutation.mutateAsync({
        eventId: event.id,
        seats: data.seats,
      });

      onSuccess(updatedEvent);
    } catch {
      // Mutation errors are displayed below.
    } finally {
      submitting.current = false;
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-seats-title"
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
      className="
        fixed inset-0 m-auto max-h-[90dvh]
        w-[calc(100%-2rem)] max-w-md
        overflow-y-auto rounded-xl border
        border-border bg-card p-6
        text-card-foreground backdrop:bg-black/50
      "
    >
      <form
        noValidate
        onSubmit={(event) => {
          void handleSubmit(submitSeats)(event);
        }}
        className="space-y-5"
      >
        <header className="space-y-2">
          <h2
            id="add-seats-title"
            className="text-xl font-semibold"
          >
            Add Seats
          </h2>

          <p className="text-sm text-muted-foreground">
            {event.name}
          </p>
        </header>

        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">
            Current available inventory
          </p>

          <p className="mt-1 text-xl font-semibold">
            {event.availableSeats} seats
          </p>
        </div>

        <FormError message={errorMessage} />

        <FormField
          id="additional-seats"
          label="Additional seats"
          type="number"
          min={1}
          max={maximum}
          step={1}
          disabled={pending || hasUnknownOutcome}
          error={errors.seats?.message}
          {...register("seats", {
            valueAsNumber: true,
          })}
        />

        <div
          aria-live="polite"
          className="rounded-lg border bg-accent-soft p-4"
        >
          <p className="text-sm text-muted-foreground">
            Estimated available inventory
          </p>

          <p className="mt-1 text-xl font-semibold">
            {validQuantity
              ? `${event.availableSeats + seats} seats`
              : "—"}
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          Final inventory is verified by the server.
        </p>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={pending}
            onClick={closeDialog}
            className="
              rounded-lg border px-4 py-3
              text-sm hover:bg-muted
              disabled:opacity-50
            "
          >
            Cancel
          </button>

          {hasUnknownOutcome || mutation.isSuccess ? (
            <button
              type="submit"
              disabled
              className="
                rounded-lg bg-primary px-4 py-3
                text-sm font-semibold
                text-primary-foreground opacity-50
              "
            >
              Add Seats
            </button>
          ) : (
            <SubmitButton
              label="Add Seats"
              pendingLabel="Adding Seats..."
              isPending={pending}
            />
          )}
        </div>
      </form>
    </dialog>
  );
}