import {
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
  eventSearchSchema,
  toEventSearchFilters,
  type EventSearchFormData,
} from "../../schemas/event-search.schema";

import type {
  EventSearchFilters,
} from "../../types/event.types";

import {
  FormField,
} from "../ui/FormField";

interface EventFiltersProps {
  onApply: (filters: EventSearchFilters) => void;
}

const defaultValues: EventSearchFormData = {
  name: "",
  venue: "",
  category: "",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
};

export function EventFilters({
  onApply,
}: EventFiltersProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventSearchFormData>({
    resolver: zodResolver(eventSearchSchema),
    defaultValues,
  });

  function onSubmit(data: EventSearchFormData) {
    onApply(toEventSearchFilters(data));
  }

  function clearFilters() {
    reset(defaultValues);
    onApply({});
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="
        mb-8 rounded-xl border border-border
        bg-card p-5 sm:p-6
      "
    >
      <div className="mb-5 flex items-center gap-2">
        <SlidersHorizontal
          aria-hidden="true"
          className="size-5"
        />

        <h2 className="text-lg font-semibold">
          Search & Filters
        </h2>
      </div>

      <div
        className="
          grid grid-cols-1 gap-4
          sm:grid-cols-2 lg:grid-cols-3
        "
      >
        <FormField
          id="event-name"
          label="Event name"
          placeholder="Search events..."
          maxLength={255}
          error={errors.name?.message}
          {...register("name")}
        />

        <FormField
          id="event-venue"
          label="Venue"
          placeholder="Enter venue"
          maxLength={255}
          error={errors.venue?.message}
          {...register("venue")}
        />

        <FormField
          id="event-category"
          label="Category"
          placeholder="Enter category"
          maxLength={100}
          error={errors.category?.message}
          {...register("category")}
        />

        <FormField
          id="event-start-date"
          label="Start date"
          type="date"
          error={errors.startDate?.message}
          {...register("startDate")}
        />

        <FormField
          id="event-end-date"
          label="End date"
          type="date"
          error={errors.endDate?.message}
          {...register("endDate")}
        />

        <div
          className="
            grid min-w-0 grid-cols-2 gap-3
            sm:col-span-2 lg:col-span-1
          "
        >
          <FormField
            id="event-min-price"
            label="Minimum price (₹)"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            error={errors.minPrice?.message}
            {...register("minPrice")}
          />

          <FormField
            id="event-max-price"
            label="Maximum price (₹)"
            type="number"
            min="0"
            step="0.01"
            placeholder="1000"
            error={errors.maxPrice?.message}
            {...register("maxPrice")}
          />
        </div>
      </div>

      <div
        className="
          mt-6 flex flex-col-reverse gap-3
          border-t border-border-subtle pt-5
          sm:flex-row sm:justify-end
        "
      >
        <button
          type="button"
          onClick={clearFilters}
          className="
            flex min-h-11 items-center
            justify-center gap-2
            rounded-lg border border-border
            px-4 py-2 text-sm font-medium
            hover:bg-muted
          "
        >
          <X
            aria-hidden="true"
            className="size-4"
          />

          Clear Filters
        </button>

        <button
          type="submit"
          className="
            flex min-h-11 items-center
            justify-center gap-2
            rounded-lg bg-primary px-5 py-2
            text-sm font-semibold
            text-primary-foreground
            hover:bg-primary-hover
          "
        >
          <Search
            aria-hidden="true"
            className="size-4"
          />

          Apply Filters
        </button>
      </div>
    </form>
  );
}