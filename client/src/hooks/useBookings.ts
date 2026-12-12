import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  bookEvent,
  getMyBookings,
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