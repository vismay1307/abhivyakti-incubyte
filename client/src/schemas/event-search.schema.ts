import { z } from "zod";

import type {
  EventSearchFilters,
} from "../types/event.types";

const MAX_TICKET_PRICE = 9_999_999_999.99;

const dateSchema = z
  .union([
    z.literal(""),
    z.iso.date(),
  ])
  .optional();

const priceSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      /^\d+(\.\d{1,2})?$/.test(value),
    {
      message: "Enter a valid non-negative price",
    }
  )
  .refine(
    (value) =>
      value === "" ||
      Number(value) <= MAX_TICKET_PRICE,
    {
      message: "Price exceeds the allowed limit",
    }
  )
  .optional();

export const eventSearchSchema = z
  .object({
    name: z.string().trim().max(255).optional(),

    venue: z.string().trim().max(255).optional(),

    category: z.string().trim().max(100).optional(),

    startDate: dateSchema,

    endDate: dateSchema,

    minPrice: priceSchema,

    maxPrice: priceSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.startDate &&
      data.endDate &&
      data.startDate > data.endDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message:
          "End date must be on or after start date",
      });
    }

    if (
      data.minPrice &&
      data.maxPrice &&
      Number(data.minPrice) >
        Number(data.maxPrice)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["maxPrice"],
        message:
          "Maximum price must be greater than or equal to minimum price",
      });
    }
  });

export type EventSearchFormData = z.infer<
  typeof eventSearchSchema
>;

export function toEventSearchFilters(
  data: EventSearchFormData
): EventSearchFilters {
  const parsed = eventSearchSchema.parse(data);

  const filters: EventSearchFilters = {};

  if (parsed.name) {
    filters.name = parsed.name;
  }

  if (parsed.venue) {
    filters.venue = parsed.venue;
  }

  if (parsed.category) {
    filters.category = parsed.category;
  }

  if (parsed.startDate) {
    filters.startDate = parsed.startDate;
  }

  if (parsed.endDate) {
    filters.endDate = parsed.endDate;
  }

  if (
    parsed.minPrice !== undefined &&
    parsed.minPrice !== ""
  ) {
    filters.minPrice = Number(parsed.minPrice);
  }

  if (
    parsed.maxPrice !== undefined &&
    parsed.maxPrice !== ""
  ) {
    filters.maxPrice = Number(parsed.maxPrice);
  }

  return filters;
}