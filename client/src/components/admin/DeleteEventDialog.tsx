import { useEffect, useRef } from "react";
import { Trash2, LoaderCircle } from "lucide-react";

import { useDeleteEvent } from "../../hooks/useAdminEvents";
import { FormError } from "../ui/FormError";

import {
  getApiErrorMessage,
  getHttpStatus,
} from "../../utils/api-error";

import type { Event } from "../../types/event.types";

interface DeleteEventDialogProps {
  event: Event;
  onClose: () => void;
  onSuccess: () => void;
}

export function DeleteEventDialog({
  event,
  onClose,
  onSuccess,
}: DeleteEventDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);

  const mutation = useDeleteEvent();

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  const status = getHttpStatus(mutation.error);

  const hasUnknownOutcome =
    mutation.isError &&
    (status === undefined || status >= 500);

  const errorMessage = mutation.isError
    ? hasUnknownOutcome
      ? "Deletion status could not be confirmed. Close this dialog and refresh the event list."
      : getApiErrorMessage(
          mutation.error,
          "Unable to delete event."
        )
    : undefined;

  function closeDialog() {
    if (!submitting.current && !mutation.isPending) {
      onClose();
    }
  }

  async function handleDelete() {
    if (
      submitting.current ||
      mutation.isPending ||
      mutation.isSuccess ||
      hasUnknownOutcome
    ) {
      return;
    }

    submitting.current = true;

    try {
      await mutation.mutateAsync(event.id);
      onSuccess();
    } catch {
      // Display mutation error inside the dialog.
    } finally {
      submitting.current = false;
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-event-title"
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
      className="
        fixed inset-0 m-auto
        max-h-[90dvh] w-[calc(100%-2rem)]
        max-w-md overflow-y-auto rounded-xl
        border border-border bg-card p-6
        text-card-foreground backdrop:bg-black/50
      "
    >
      <div className="space-y-5">
        <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10">
          <Trash2 className="text-destructive" />
        </div>

        <h2
          id="delete-event-title"
          className="text-xl font-semibold"
        >
          Delete Event?
        </h2>

        <p className="text-sm text-muted-foreground">
          Are you sure you want to delete{" "}
          <strong className="text-foreground">
            {event.name}
          </strong>
          ?
        </p>

        <p className="text-sm text-muted-foreground">
          This action cannot be undone. Events with existing
          bookings cannot be deleted.
        </p>

        <FormError message={errorMessage} />

        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            autoFocus
            disabled={mutation.isPending}
            onClick={closeDialog}
            className="
              rounded-lg border px-4 py-3 text-sm
              hover:bg-muted disabled:opacity-50
            "
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={
              mutation.isPending ||
              mutation.isSuccess ||
              hasUnknownOutcome
            }
            onClick={() => void handleDelete()}
            className="
              inline-flex items-center gap-2 rounded-lg
              bg-destructive px-4 py-3 text-sm
              font-semibold text-white
              disabled:opacity-50
            "
          >
            {mutation.isPending && (
              <LoaderCircle size={16} className="animate-spin" />
            )}

            {mutation.isPending
              ? "Deleting..."
              : "Delete Event"}
          </button>
        </div>
      </div>
    </dialog>
  );
}