import {
  useEffect,
  useRef,
} from "react";

import {
  LoaderCircle,
  TriangleAlert,
  X,
} from "lucide-react";

import type {
  Booking,
  BookingHistory,
} from "../../types/booking.types";

import { useCancelBooking } from "../../hooks/useBookings";

import { useEventAvailability } from "../../hooks/useEventAvailability";

import { getCancellationEligibility } from "../../utils/booking-availability";

import { formatBookingPrice } from "../../utils/booking-price";

import {
  getApiErrorMessage,
  getHttpStatus,
} from "../../utils/api-error";

import { FormError } from "../ui/FormError";

interface CancelBookingDialogProps {
  booking: BookingHistory;

  onClose: () => void;

  onCancelled: (booking: Booking) => void;
}

export function CancelBookingDialog({
  booking,
  onClose,
  onCancelled,
}: CancelBookingDialogProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submitting = useRef(false);

  const mutation = useCancelBooking();

  const availability = useEventAvailability({
    eventDate: booking.event.eventDate,
    availableSeats: 1,
  });

  const eligibility =
    getCancellationEligibility(booking);

  const status = getHttpStatus(mutation.error);

  const hasUnknownOutcome =
    mutation.isError &&
    (status === undefined || status >= 500);

  const canCancel =
    eligibility === "eligible" &&
    availability === "available" &&
    !mutation.isPending &&
    !mutation.isSuccess &&
    !hasUnknownOutcome;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  function closeDialog() {
    if (
      submitting.current ||
      mutation.isPending
    ) {
      return;
    }

    onClose();
  }

  async function handleCancellation() {
    if (
      submitting.current ||
      !canCancel ||
      getCancellationEligibility(booking) !==
        "eligible"
    ) {
      return;
    }

    submitting.current = true;

    try {
      const result =
        await mutation.mutateAsync(booking.id);

      onCancelled(result);
    } catch {
      // The mutation error is displayed below.
    } finally {
      submitting.current = false;
    }
  }

  const errorMessage = mutation.isError
    ? hasUnknownOutcome
      ? "Cancellation status could not be confirmed. Refresh My Bookings before trying again."
      : getApiErrorMessage(
          mutation.error,
          "Unable to cancel this booking."
        )
    : undefined;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cancel-booking-title"
      aria-describedby="cancel-booking-description"
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
      className="
        fixed inset-0 m-auto
        max-h-[90dvh] w-[calc(100%-2rem)]
        max-w-md overflow-y-auto
        rounded-xl border border-border
        bg-card p-6 text-card-foreground
        backdrop:bg-black/50
      "
    >
      <div className="flex items-start justify-between gap-4">
        <div className="rounded-full bg-destructive/10 p-3">
          <TriangleAlert
            size={24}
            className="text-destructive"
            aria-hidden="true"
          />
        </div>

        <button
          type="button"
          aria-label="Close cancellation dialog"
          disabled={mutation.isPending}
          onClick={closeDialog}
          className="
            rounded-lg p-2
            text-muted-foreground
            hover:bg-muted
            disabled:opacity-50
          "
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-5 space-y-2">
        <h2
          id="cancel-booking-title"
          className="text-xl font-semibold"
        >
          Cancel Booking?
        </h2>

        <p
          id="cancel-booking-description"
          className="text-sm leading-relaxed text-muted-foreground"
        >
          Are you sure you want to cancel this
          booking? This action cannot be undone.
        </p>
      </div>

      <div className="mt-5 space-y-3 rounded-lg bg-muted p-4">
        <h3 className="wrap-break-word font-semibold">
          {booking.event.name}
        </h3>

        <p className="text-sm text-muted-foreground">
          {booking.tickets}{" "}
          {booking.tickets === 1
            ? "ticket"
            : "tickets"}{" "}
          · {booking.event.venue}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">
            Booking amount
          </span>

          <span className="font-semibold">
            {formatBookingPrice(booking.totalPrice)}
          </span>
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        Your reserved seats will be released once
        cancellation is confirmed.
      </p>

      {!mutation.isError &&
        eligibility !== "eligible" && (
          <p className="mt-4 text-sm text-destructive">
            {eligibility === "cancelled"
              ? "This booking is already cancelled."
              : eligibility === "started"
                ? "This event has already started."
                : "Cancellation is unavailable."}
          </p>
        )}

      <div className="mt-4">
        <FormError message={errorMessage} />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={mutation.isPending}
          onClick={closeDialog}
          className="
            min-h-11 rounded-lg
            border border-border bg-card
            px-3 py-3 text-sm font-medium
            hover:bg-muted
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          Keep Booking
        </button>

        <button
          type="button"
          disabled={!canCancel}
          aria-busy={mutation.isPending}
          onClick={() => void handleCancellation()}
          className="
            inline-flex min-h-11 items-center
            justify-center gap-2 rounded-lg
            bg-destructive px-3 py-3
            text-sm font-semibold text-white
            hover:opacity-90
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          {mutation.isPending && (
            <LoaderCircle
              size={16}
              className="animate-spin"
              aria-hidden="true"
            />
          )}

          {mutation.isPending
            ? "Cancelling..."
            : "Confirm Cancellation"}
        </button>
      </div>
    </dialog>
  );
}