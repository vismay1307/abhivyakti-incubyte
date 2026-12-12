import {
  useEffect,
  useRef,
} from "react";

import {
  CheckCircle2,
  Minus,
  Plus,
  X,
} from "lucide-react";

import {
  useForm,
  useWatch,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import type {
  Event,
} from "../../types/event.types";

import {
  createBookingSchema,
  type BookingFormData,
} from "../../schemas/booking.schema";

import {
  calculateBookingTotal,
  formatBookingPrice,
} from "../../utils/booking-price";

import {
  useBookEvent,
} from "../../hooks/useBookings";

import {
  useEventAvailability,
} from "../../hooks/useEventAvailability";

import {
  getEventAvailability,
} from "../../utils/event-availability";

import {
  getApiErrorMessage,
  getHttpStatus,
} from "../../utils/api-error";

import {
  FormError,
} from "../ui/FormError";

import {
  SubmitButton,
} from "../ui/SubmitButton";

interface BookingDialogProps {
  event: Event;
  onClose: () => void;
}

export function BookingDialog({
  event,
  onClose,
}: BookingDialogProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submitting = useRef(false);

  const mutation = useBookEvent();

  const availability =
    useEventAvailability(event);

  const maximum = Math.min(
    event.availableSeats,
    2_147_483_647
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<BookingFormData>({
    resolver: zodResolver(
      createBookingSchema(maximum)
    ),
    defaultValues: {
      tickets: 1,
    },
  });

  const quantity = useWatch({
    control,
    name: "tickets",
  });

  const isPending =
    mutation.isPending || isSubmitting;

  const canBook =
    availability === "available";

  const hasUnknownOutcome =
    mutation.isError &&
    (
      getHttpStatus(mutation.error) === undefined ||
      (getHttpStatus(mutation.error) ?? 0) >= 500
    );

  const validQuantity =
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= maximum;

  const estimatedTotal = validQuantity
    ? formatBookingPrice(
        calculateBookingTotal(
          event.ticketPrice,
          quantity
        )
      )
    : "—";

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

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
    if (!isPending && !submitting.current) {
      onClose();
    }
  }

  function changeQuantity(change: number) {
    const current = Number.isFinite(quantity)
      ? quantity
      : 1;

    const next = Math.min(
      maximum,
      Math.max(1, current + change)
    );

    setValue("tickets", next, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  async function onSubmit(
    data: BookingFormData
  ) {
    if (
      submitting.current ||
      mutation.isPending ||
      mutation.isSuccess ||
      hasUnknownOutcome ||
      getEventAvailability(event) !== "available"
    ) {
      return;
    }

    submitting.current = true;

    try {
      await mutation.mutateAsync({
        eventId: event.id,
        tickets: data.tickets,
      });
    } catch {
      // Mutation error is displayed below.
    } finally {
      submitting.current = false;
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-dialog-title"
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
        backdrop:bg-black/50 sm:p-8
      "
    >
      {mutation.isSuccess ? (
        <div className="text-center">
          <CheckCircle2
            aria-hidden="true"
            className="mx-auto mb-4 size-12 text-success"
          />

          <h2
            id="booking-dialog-title"
            className="text-2xl font-semibold"
          >
            Booking Confirmed
          </h2>

          <p className="mt-3 text-sm text-muted-foreground">
            Your tickets have been booked successfully.
          </p>

          <div className="mt-6 space-y-3 rounded-lg border border-border bg-background p-4 text-left">
            <p className="text-sm">
              Event: {event.name}
            </p>

            <p className="text-sm">
              Tickets: {mutation.data.tickets}
            </p>

            <p className="break-all text-xs text-muted-foreground">
              Booking ID: {mutation.data.id}
            </p>

            <p className="text-xl font-semibold">
              {formatBookingPrice(
                mutation.data.totalPrice
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={closeDialog}
            className="
              mt-6 min-h-11 w-full
              rounded-lg bg-primary px-4 py-3
              text-sm font-semibold
              text-primary-foreground
              hover:bg-primary-hover
            "
          >
            Done
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <h2
              id="booking-dialog-title"
              className="text-2xl font-semibold"
            >
              Book Tickets
            </h2>

            <button
              type="button"
              aria-label="Close booking dialog"
              disabled={isPending}
              onClick={closeDialog}
              className="rounded-lg p-2 hover:bg-muted disabled:opacity-50"
            >
              <X
                aria-hidden="true"
                className="size-5"
              />
            </button>
          </div>

          <div className="mt-5 border-b border-border-subtle pb-5">
            <h3 className="break-words text-lg font-semibold">
              {event.name}
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              {event.venue}
            </p>
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">
                Price per ticket
              </span>

              <span className="font-medium">
                {formatBookingPrice(
                  event.ticketPrice.toFixed(2)
                )}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">
                Available seats
              </span>

              <span className="font-medium">
                {event.availableSeats}
              </span>
            </div>
          </div>

          {!canBook && (
            <p className="mt-4 text-sm text-destructive">
              This event is no longer available for booking.
            </p>
          )}

          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="mt-6"
          >
            <label
              htmlFor="ticket-quantity"
              className="text-sm font-medium"
            >
              Ticket quantity
            </label>

            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={
                  isPending ||
                  !canBook ||
                  quantity <= 1
                }
                onClick={() => changeQuantity(-1)}
                className="
                  size-11 shrink-0 rounded-lg
                  border border-border
                  hover:bg-muted
                  disabled:opacity-40
                "
              >
                <Minus
                  aria-hidden="true"
                  className="mx-auto size-4"
                />
              </button>

              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={maximum}
                step={1}
                disabled={isPending || !canBook}
                aria-invalid={Boolean(errors.tickets)}
                aria-describedby={
                  errors.tickets
                    ? "ticket-quantity-error"
                    : undefined
                }
                {...register("tickets", {
                  valueAsNumber: true,
                })}
                className="
                  h-11 min-w-0 flex-1
                  rounded-lg border border-input
                  bg-background px-3
                  text-center font-semibold
                  focus-visible:outline-2
                  focus-visible:outline-ring
                "
              />

              <button
                type="button"
                aria-label="Increase quantity"
                disabled={
                  isPending ||
                  !canBook ||
                  quantity >= maximum
                }
                onClick={() => changeQuantity(1)}
                className="
                  size-11 shrink-0 rounded-lg
                  border border-border
                  hover:bg-muted
                  disabled:opacity-40
                "
              >
                <Plus
                  aria-hidden="true"
                  className="mx-auto size-4"
                />
              </button>
            </div>

            {errors.tickets && (
              <p
                id="ticket-quantity-error"
                className="mt-2 text-xs text-destructive"
              >
                {errors.tickets.message}
              </p>
            )}

            <div className="my-6 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-5">
              <span className="text-sm font-medium">
                Estimated total
              </span>

              <span
                aria-live="polite"
                className="break-all text-xl font-semibold"
              >
                {estimatedTotal}
              </span>
            </div>

            <FormError
              message={
                mutation.isError
                  ? hasUnknownOutcome
                    ? "Booking status could not be confirmed. Check My Bookings before trying again."
                    : getApiErrorMessage(mutation.error)
                  : undefined
              }
            />

            <fieldset
              disabled={!canBook || hasUnknownOutcome}
              className="mt-4 min-w-0 disabled:opacity-50"
            >
              <SubmitButton
                label="Confirm Booking"
                pendingLabel="Booking..."
                isPending={isPending}
              />
            </fieldset>

            <button
              type="button"
              disabled={isPending}
              onClick={closeDialog}
              className="
                mt-3 min-h-11 w-full
                rounded-lg border border-border
                px-4 py-3 text-sm font-medium
                hover:bg-muted
                disabled:opacity-50
              "
            >
              Cancel
            </button>
          </form>
        </>
      )}
    </dialog>
  );
}