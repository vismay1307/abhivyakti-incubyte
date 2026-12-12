import { apiClient } from "./client";

import type {
  Event,
  EventSearchFilters,
  EventsResponse,
} from "../types/event.types";

export async function getEvents(
  signal?: AbortSignal
): Promise<Event[]> {
  const response = await apiClient.get<EventsResponse>(
    "/events",
    { signal }
  );

  return response.data.data;
}

export async function searchEvents(
  filters: EventSearchFilters,
  signal?: AbortSignal
): Promise<Event[]> {
  const params = Object.fromEntries(
    Object.entries(filters)
      .map(([key, value]) => [
        key,
        typeof value === "string"
          ? value.trim()
          : value,
      ])
      .filter(
        ([, value]) =>
          value !== undefined &&
          value !== null &&
          value !== ""
      )
  );

  const response = await apiClient.get<EventsResponse>(
    "/events/search",
    {
      params,
      signal,
    }
  );

  return response.data.data;
}