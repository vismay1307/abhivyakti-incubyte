import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import type { QueryClient } from "@tanstack/react-query";

import {
  createEvent,
  updateEvent,
  deleteEvent,
  addEventSeats,
} from "../api/admin-events.api";

import { eventQueryKeys } from "../api/event-query-keys";
import { bookingQueryKeys } from "../api/booking-query-keys";

import { getHttpStatus } from "../utils/api-error";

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

function refreshEvents(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    queryKey: eventQueryKeys.all,
  });
}

async function refreshEventsAndBookings(
  queryClient: QueryClient
) {
  await Promise.all([
    refreshEvents(queryClient),

    queryClient.invalidateQueries({
      queryKey: bookingQueryKeys.all,
    }),
  ]);
}

function shouldRefreshAfterError(error: unknown) {
  const status = getHttpStatus(error);

  return (
    status === undefined ||
    status >= 500 ||
    status === 404 ||
    status === 409
  );
}

export function useCreateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createEvent,

    retry: false,

    onSuccess: () => refreshEvents(queryClient),

    onError: async (error) => {
      if (shouldRefreshAfterError(error)) {
        await refreshEvents(queryClient);
      }
    },
  });
}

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
      if (shouldRefreshAfterError(error)) {
        await refreshEventsAndBookings(queryClient);
      }
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteEvent,

    retry: false,

    onSuccess: () => refreshEvents(queryClient),

    onError: async (error) => {
      if (shouldRefreshAfterError(error)) {
        await refreshEvents(queryClient);
      }
    },
  });
}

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

    onError: async (error) => {
      if (shouldRefreshAfterError(error)) {
        await refreshEvents(queryClient);
      }
    },
  });
}