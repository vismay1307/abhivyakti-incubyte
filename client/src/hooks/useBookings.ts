import {
  useMutation,
  useQuery,
  useQueryClient,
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

export function useBookEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      eventId,
      tickets,
    }: BookEventInput) =>
      bookEvent(eventId, { tickets }),

    retry: false,

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: eventQueryKeys.all,
        }),

        queryClient.invalidateQueries({
          queryKey: bookingQueryKeys.all,
        }),
      ]);
    },

    onError: async (error) => {
      const status = getHttpStatus(error);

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

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: bookingQueryKeys.all,
        }),

        queryClient.invalidateQueries({
          queryKey: eventQueryKeys.all,
        }),
      ]);
    },

    onError: async (error) => {
      const status = getHttpStatus(error);

      const shouldRefresh =
        status === undefined ||
        status >= 500 ||
        status === 400 ||
        status === 403 ||
        status === 404 ||
        status === 409;

      if (shouldRefresh) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: bookingQueryKeys.all,
          }),

          queryClient.invalidateQueries({
            queryKey: eventQueryKeys.all,
          }),
        ]);
      }
    },
  });
}