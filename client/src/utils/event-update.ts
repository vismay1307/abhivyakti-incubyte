import {
  toCreateEventRequest,
  type EventFormData,
} from "../schemas/admin-event.schema";

import type {
  CreateEventRequest,
  UpdateEventRequest,
} from "../types/admin-event.types";

export function getEventChanges(
  initialValues: EventFormData,
  currentValues: EventFormData
): UpdateEventRequest {
  const initial = toCreateEventRequest(initialValues);
  const current = toCreateEventRequest(currentValues);

  const keys = Object.keys(current) as Array<
    keyof CreateEventRequest
  >;

  return Object.fromEntries(
    keys
      .filter((key) => initial[key] !== current[key])
      .map((key) => [key, current[key]])
  ) as UpdateEventRequest;
}