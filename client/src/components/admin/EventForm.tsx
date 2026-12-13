import { useRef } from "react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
  eventFormSchema,
  type EventFormData,
} from "../../schemas/admin-event.schema";

import { FormField } from "../ui/FormField";
import { FormError } from "../ui/FormError";
import { SubmitButton } from "../ui/SubmitButton";

interface EventFormProps {
  initialValues?: EventFormData;

  onSubmit: (data: EventFormData) => Promise<void>;

  onCancel: () => void;

  isPending?: boolean;

  errorMessage?: string;

  submitLabel?: string;

  pendingLabel?: string;

  submissionDisabled?: boolean;
}

const defaultValues: EventFormData = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  eventDate: "",
  ticketPrice: 0,
  availableSeats: 0,
};

export function EventForm({
  initialValues,
  onSubmit,
  onCancel,
  isPending = false,
  errorMessage,
  submitLabel = "Create Event",
  pendingLabel = "Saving...",
  submissionDisabled = false,
}: EventFormProps) {
  const submitting = useRef(false);

const {
  register,
  handleSubmit,
  trigger,
  formState: {
    errors,
    isSubmitting,
  },
} = useForm<EventFormData>({
  resolver: zodResolver(eventFormSchema),

  mode: "onSubmit",

  reValidateMode: "onChange",

  defaultValues:
    initialValues ?? defaultValues,
});
  const pending = isPending || isSubmitting;

  async function submitForm(data: EventFormData) {
    if (
      submitting.current ||
      isPending ||
      submissionDisabled
    ) {
      return;
    }

    submitting.current = true;

    try {
      await onSubmit(data);
    } catch {
      // The parent page owns API error handling.
      // Keep the form values available for correction.
    } finally {
      submitting.current = false;
    }
  }

  return (
    <form
  noValidate
  onSubmit={(event) => {
    void handleSubmit(
      (data) => {
        console.log("Form validation passed:", data);
        return submitForm(data);
      },
      (errors) => {
        console.error("Form validation failed:", errors);
      }
    )(event);
  }}
  className="
    space-y-6 rounded-xl
    border border-border bg-card
    p-5 sm:p-8
  "
>
      <FormError message={errorMessage} />

      <fieldset
        disabled={pending || submissionDisabled}
        className="min-w-0 space-y-6"
      >
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">
            Event information
          </h2>

          <p className="text-sm text-muted-foreground">
            Provide the basic details of the event.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="event-code"
            label="Event code"
            placeholder="MUSIC001"
            maxLength={50}
            error={errors.eventCode?.message}
            {...register("eventCode")}
          />

          <FormField
            id="event-name"
            label="Event name"
            placeholder="Music Festival"
            maxLength={255}
            error={errors.name?.message}
            {...register("name")}
          />

          <FormField
            id="event-venue"
            label="Venue"
            placeholder="Ahmedabad"
            maxLength={255}
            error={errors.venue?.message}
            {...register("venue")}
          />

          <FormField
            id="event-category"
            label="Category"
            placeholder="Concert"
            maxLength={100}
            error={errors.category?.message}
            {...register("category")}
          />

          <div className="sm:col-span-2">
<FormField
  id="event-date"
  label="Event date and time (IST)"
  type="datetime-local"
  error={errors.eventDate?.message}
  {...register("eventDate", {
    onChange: async () => {
      await trigger("eventDate");
    },
  })}
/>

            <p className="mt-2 text-xs text-muted-foreground">
              Enter the event time in Indian Standard Time.
            </p>
          </div>
        </div>

        <div className="space-y-5 border-t border-border-subtle pt-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">
              Ticket information
            </h2>

            <p className="text-sm text-muted-foreground">
              Set the ticket price and available inventory.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              id="ticket-price"
              label="Ticket price (₹)"
              type="number"
              min={0}
              max={9999999999.99}
              step="0.01"
              error={errors.ticketPrice?.message}
              {...register("ticketPrice", {
                valueAsNumber: true,
              })}
            />

            <FormField
              id="available-seats"
              label="Available seats"
              type="number"
              min={0}
              max={2147483647}
              step={1}
              error={errors.availableSeats?.message}
              {...register("availableSeats", {
                valueAsNumber: true,
              })}
            />
          </div>

          <p className="text-xs text-muted-foreground">
            A ticket price of ₹0 creates a free event.
            Zero available seats marks the event as sold out.
          </p>
        </div>
      </fieldset>

      <div
        className="
          flex flex-col-reverse gap-3
          border-t border-border-subtle pt-6
          sm:flex-row sm:justify-end
        "
      >
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!submitting.current && !pending) {
              onCancel();
            }
          }}
          className="
            min-h-11 rounded-lg border
            border-border bg-card px-5 py-3
            text-sm font-medium
            hover:bg-muted
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          Cancel
        </button>

        <div className="sm:min-w-40">
          {submissionDisabled && !pending ? (
            <button
              type="submit"
              disabled
              className="
                min-h-11 w-full rounded-lg
                bg-primary px-5 py-3 text-sm
                font-semibold text-primary-foreground
                opacity-50
              "
            >
              {submitLabel}
            </button>
          ) : (
            <SubmitButton
              label={submitLabel}
              pendingLabel={pendingLabel}
              isPending={pending}
            />
          )}
        </div>
      </div>
    </form>
  );
}