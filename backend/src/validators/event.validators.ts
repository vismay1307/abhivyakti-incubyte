import { z } from "zod";

const MAX_SEATS = 2147483647;
const MAX_TICKET_PRICE = 9999999999.99;

// Reusable event code validation
const eventCodeSchema = z
  .string()
  .trim()
  .min(1, "Event code is required")
  .max(50)
  .toUpperCase();

// Reusable monetary validation
const ticketPriceSchema = z
  .number()
  .finite()
  .min(0)
  .max(MAX_TICKET_PRICE)
  .refine(
    (price) => /^\d+(\.\d{1,2})?$/.test(String(price)),
    {
      message: "Ticket price must have at most two decimal places",
    }
  );
// Event date must contain a valid timezone
// and must be strictly in the future.
const eventDateSchema = z
  .iso.datetime({
    offset: true,
  })
  .refine(
    (value) => {
      const timestamp = new Date(value).getTime();

      return (
        Number.isFinite(timestamp) &&
        timestamp > Date.now()
      );
    },
    {
      message:
        "Event date and time must be in the future",
    }
  );
// ==========================================
// CREATE EVENT
// ==========================================

export const createEventSchema = z
  .object({
    eventCode: eventCodeSchema,

    name: z.string().trim().min(1).max(255),

    venue: z.string().trim().min(1).max(255),

    category: z.string().trim().min(1).max(100),

    eventDate: eventDateSchema,

    ticketPrice: ticketPriceSchema,

    availableSeats: z
      .number()
      .int()
      .min(0)
      .max(MAX_SEATS),
  })
  .strict();

// ==========================================
// UPDATE EVENT
// ==========================================

export const updateEventSchema = createEventSchema
  .partial()
  .refine(
    (input) => Object.keys(input).length > 0,
    {
      message: "At least one field must be provided",
    }
  );

// ==========================================
// EVENT ID
// ==========================================

export const eventIdSchema = z.uuid();

// ==========================================
// SEARCH FILTERS
// ==========================================

// Query parameters arrive as strings
const priceFilterSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/)
  .transform(Number)
  .pipe(ticketPriceSchema);

export const searchEventSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(255)
      .optional(),

    venue: z
      .string()
      .trim()
      .min(1)
      .max(255)
      .optional(),

    category: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .optional(),

    startDate: z.iso.date().optional(),

    endDate: z.iso.date().optional(),

    minPrice: priceFilterSchema.optional(),

    maxPrice: priceFilterSchema.optional(),
  })
  .strict()
  .superRefine((filters, ctx) => {
    if (
      filters.startDate !== undefined &&
      filters.endDate !== undefined &&
      filters.startDate > filters.endDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must not be before start date",
      });
    }

    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["maxPrice"],
        message: "Maximum price must not be below minimum price",
      });
    }
  });

// ==========================================
// ADD SEATS
// ==========================================

export const addSeatsSchema = z
  .object({
    seats: z
      .number()
      .int()
      .min(1)
      .max(MAX_SEATS),
  })
  .strict();

// ==========================================
// INFERRED TYPES
// ==========================================

export type CreateEventInput = z.infer<
  typeof createEventSchema
>;

export type UpdateEventInput = z.infer<
  typeof updateEventSchema
>;

export type SearchEventInput = z.infer<
  typeof searchEventSchema
>;

export type AddSeatsInput = z.infer<
  typeof addSeatsSchema
>;