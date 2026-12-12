import {
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import {
  createEvent,
  updateEvent,
  deleteEvent,
  addEventSeats,
} from "../api/admin-events.api";

import { eventQueryKeys } from "../api/event-query-keys";
import { bookingQueryKeys } from "../api/booking-query-keys";

import {
  shouldRefreshEventsAfterError,
} from "../utils/admin-mutation-error";

import type {
  UpdateEventRequest,
} from "../types/admin-event.types";

interface UpdateEventInput {
  eventId: string;
  input: UpdateEventRequest;
}

interface AddEventSeatsInput {
  eventId: string;
  seats: number;
}

// Refresh upcoming and filtered event queries.
function refreshEvents(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    queryKey: eventQueryKeys.all,
  });
}

// Refresh events and booking history after event updates.
async function refreshEventsAndBookings(
  queryClient: QueryClient
): Promise<void> {
  await Promise.all([
    refreshEvents(queryClient),

    queryClient.invalidateQueries({
      queryKey: bookingQueryKeys.all,
    }),
  ]);
}

// Refresh event data after uncertain outcomes or conflicts.
async function refreshEventsAfterError(
  queryClient: QueryClient,
  error: unknown
): Promise<void> {
  if (shouldRefreshEventsAfterError(error)) {
    await refreshEvents(queryClient);
  }
}

// Create Event
export function useCreateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createEvent,

    retry: false,

    onSuccess: () => refreshEvents(queryClient),

    onError: (error) =>
      refreshEventsAfterError(queryClient, error),
  });
}

// Update Event
export function useUpdateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      eventId,
      input,
    }: UpdateEventInput) =>
      updateEvent(eventId, input),

    retry: false,

    onSuccess: () =>
      refreshEventsAndBookings(queryClient),

    onError: async (error) => {
      if (shouldRefreshEventsAfterError(error)) {
        await refreshEventsAndBookings(queryClient);
      }
    },
  });
}

// Delete Event
export function useDeleteEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteEvent,

    retry: false,

    onSuccess: () => refreshEvents(queryClient),

    onError: (error) =>
      refreshEventsAfterError(queryClient, error),
  });
}

// Add Event Seats
export function useAddEventSeats() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      eventId,
      seats,
    }: AddEventSeatsInput) =>
      addEventSeats(eventId, { seats }),

    retry: false,

    onSuccess: () => refreshEvents(queryClient),

    onError: (error) =>
      refreshEventsAfterError(queryClient, error),
  });
}