import { useQuery } from "@tanstack/react-query";

import {
  getEvents,
  searchEvents,
} from "../api/events.api";

import {
  eventQueryKeys,
} from "../api/event-query-keys";

import type {
  EventSearchFilters,
} from "../types/event.types";

export function useEvents(
  enabled = true
) {
  return useQuery({
    queryKey: eventQueryKeys.upcoming(),

    queryFn: ({ signal }) =>
      getEvents(signal),

    enabled,
  });
}

export function useSearchEvents(
  filters: EventSearchFilters,
  enabled = true
) {
  return useQuery({
    queryKey: eventQueryKeys.search(filters),

    queryFn: ({ signal }) =>
      searchEvents(filters, signal),

    enabled,
  });
}