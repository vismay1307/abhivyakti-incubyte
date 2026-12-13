import { z } from "zod";

import type { Event } from "../types/event.types";

import type {
  CreateEventRequest,
} from "../types/admin-event.types";

const MAX_SEATS = 2147483647;

const MAX_TICKET_PRICE = 9_999_999_999.99;

const IST_OFFSET_MS = 330 * 60 * 1000;

const localDateTimeSchema = z
  .string()
  .min(1, "Event date is required")
  .refine(
    (value) =>
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value),
    "Enter a valid event date and time"
  )
  .refine((value) => {
    const date = new Date(`${value}:00.000Z`);

    if (!Number.isFinite(date.getTime())) {
      return false;
    }

    return date.toISOString().slice(0, 16) === value;
  }, "Enter a valid event date and time")
  .refine((value) => {
    // Invalid formats are handled by earlier validations.
    if (
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
    ) {
      return true;
    }

    const calendarDate = new Date(`${value}:00.000Z`);

    if (
      !Number.isFinite(calendarDate.getTime()) ||
      calendarDate.toISOString().slice(0, 16) !== value
    ) {
      return true;
    }

    // Interpret the selected date and time as IST.
    const eventTimestamp = new Date(
      `${value}:00+05:30`
    ).getTime();

    // Event must be strictly in the future.
    return eventTimestamp > Date.now();
  }, "Event date and time must be in the future");
export const eventFormSchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .min(1, "Event code is required")
      .max(50, "Event code cannot exceed 50 characters")
      .toUpperCase(),

    name: z
      .string()
      .trim()
      .min(1, "Event name is required")
      .max(255, "Event name cannot exceed 255 characters"),

    venue: z
      .string()
      .trim()
      .min(1, "Venue is required")
      .max(255, "Venue cannot exceed 255 characters"),

    category: z
      .string()
      .trim()
      .min(1, "Category is required")
      .max(100, "Category cannot exceed 100 characters"),

    eventDate: localDateTimeSchema,

    ticketPrice: z
      .number({
        error: "Enter a valid ticket price",
      })
      .finite()
      .min(0, "Ticket price cannot be negative")
      .max(
        MAX_TICKET_PRICE,
        "Ticket price exceeds the allowed limit"
      )
      .refine(
        (value) => Number(value.toFixed(2)) === value,
        "Ticket price can have at most two decimal places"
      ),

    availableSeats: z
      .number({
        error: "Enter a valid seat count",
      })
      .int("Available seats must be a whole number")
      .min(0, "Available seats cannot be negative")
      .max(MAX_SEATS, "Seat count exceeds the allowed limit"),
  })
  .strict();

export const addSeatsSchema = z
  .object({
    seats: z
      .number({
        error: "Enter a valid seat count",
      })
      .int("Seats must be a whole number")
      .min(1, "Add at least one seat")
      .max(MAX_SEATS, "Seat count exceeds the allowed limit"),
  })
  .strict();

export type EventFormData =
  z.infer<typeof eventFormSchema>;

export type AddSeatsFormData =
  z.infer<typeof addSeatsSchema>;

export function toCreateEventRequest(
  input: EventFormData
): CreateEventRequest {
  const data = eventFormSchema.parse(input);

  const eventDate = new Date(
    `${data.eventDate}:00+05:30`
  ).toISOString();

  return {
    ...data,
    eventDate,
  };
}

export function toEventFormValues(
  event: Event
): EventFormData {
  const date = new Date(event.eventDate);

  const eventDate = Number.isFinite(date.getTime())
    ? new Date(
        date.getTime() + IST_OFFSET_MS
      ).toISOString().slice(0, 16)
    : "";

  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    eventDate,
    ticketPrice: event.ticketPrice,
    availableSeats: event.availableSeats,
  };
}