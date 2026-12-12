import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type {
  QueryClient,
} from "@tanstack/react-query";

import {
  bookEvent,
  getMyBookings,
  cancelBooking,
} from "../api/bookings.api";

import { eventQueryKeys } from "../api/event-query-keys";

import { bookingQueryKeys } from "../api/booking-query-keys";

import { getHttpStatus } from "../utils/api-error";

interface BookEventInput {
  eventId: string;
  tickets: number;
}

async function refreshBookingAndEventData(
  queryClient: QueryClient
) {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: eventQueryKeys.all,
    }),

    queryClient.invalidateQueries({
      queryKey: bookingQueryKeys.all,
    }),
  ]);
}

function isUnknownOutcome(
  status: number | undefined
) {
  return status === undefined || status >= 500;
}

export function useBookEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      eventId,
      tickets,
    }: BookEventInput) =>
      bookEvent(eventId, { tickets }),

    retry: false,

    onSuccess: () =>
      refreshBookingAndEventData(queryClient),

    onError: async (error) => {
      const status = getHttpStatus(error);

      if (isUnknownOutcome(status)) {
        await refreshBookingAndEventData(
          queryClient
        );

        return;
      }

      if (
        status === 400 ||
        status === 404 ||
        status === 409
      ) {
        await queryClient.invalidateQueries({
          queryKey: eventQueryKeys.all,
        });
      }
    },
  });
}

export function useMyBookings(
  userId: string | undefined
) {
  return useQuery({
    queryKey: bookingQueryKeys.mine(userId ?? ""),

    queryFn: ({ signal }) =>
      getMyBookings(signal),

    enabled: Boolean(userId),
  });
}

export function useCancelBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) =>
      cancelBooking(bookingId),

    retry: false,

    onSuccess: () =>
      refreshBookingAndEventData(queryClient),

    onError: async (error) => {
      const status = getHttpStatus(error);

      if (
        isUnknownOutcome(status) ||
        status === 400 ||
        status === 403 ||
        status === 404 ||
        status === 409
      ) {
        await refreshBookingAndEventData(
          queryClient
        );
      }
    },
  });
}