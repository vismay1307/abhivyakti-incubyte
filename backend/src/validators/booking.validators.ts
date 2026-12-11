import { z } from "zod";

const MAX_TICKETS = 2147483647;

export const bookEventSchema = z
  .object({
    tickets: z
      .number()
      .int("Ticket quantity must be an integer")
      .min(1, "At least one ticket is required")
      .max(MAX_TICKETS, "Ticket quantity exceeds maximum limit"),
  })
  .strict();

export const bookingIdSchema = z.uuid();

export type BookEventInput = z.infer<
  typeof bookEventSchema
>;