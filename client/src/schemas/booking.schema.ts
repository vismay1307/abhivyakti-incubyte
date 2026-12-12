import { z } from "zod";

const MAX_TICKETS = 2_147_483_647;

export function createBookingSchema(
  availableSeats: number
) {
  const maximum = Math.min(
    availableSeats,
    MAX_TICKETS
  );

  return z.object({
    tickets: z
      .number({
        error: "Enter a valid ticket quantity",
      })
      .int("Ticket quantity must be a whole number")
      .min(1, "Select at least one ticket")
      .max(
        maximum,
        `Only ${maximum} seats are available`
      ),
  }).strict();
}

export type BookingFormData = z.infer<
  ReturnType<typeof createBookingSchema>
>;