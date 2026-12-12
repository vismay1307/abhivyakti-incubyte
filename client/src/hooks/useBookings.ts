import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  bookEvent,
} from "../api/bookings.api";

import {
  bookingQueryKeys,
} from "../api/booking-query-keys";

import {
  eventQueryKeys,
} from "../api/event-query-keys";

import {
  getHttpStatus,
} from "../utils/api-error";

interface BookEventVariables {
  eventId: string;
  tickets: number;
}

export function useBookEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      eventId,
      tickets,
    }: BookEventVariables) =>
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
        status === 409 ||
        status === 400 ||
        status === 404
      ) {
        await queryClient.invalidateQueries({
          queryKey: eventQueryKeys.all,
        });
      }
    },
  });
}