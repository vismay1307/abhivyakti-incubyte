import type { ReactNode } from "react";

import {
  describe,
  expect,
  it,
  vi,
  beforeEach,
} from "vitest";

import {
  act,
  renderHook,
} from "@testing-library/react";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { cancelBooking } from "../../../src/api/bookings.api";

import { useCancelBooking } from "../../../src/hooks/useBookings";

import { bookingQueryKeys } from "../../../src/api/booking-query-keys";

import { eventQueryKeys } from "../../../src/api/event-query-keys";

import {
  bookingFixture,
  cancelledBookingFixture,
} from "../../mocks/booking.fixture";

vi.mock("../../../src/api/bookings.api", () => ({
  bookEvent: vi.fn(),
  getMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

const mockedCancelBooking =
  vi.mocked(cancelBooking);

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: {
        retry: false,
      },
    },
  });

  function Wrapper({
    children,
  }: {
    children: ReactNode;
  }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  }

  return {
    wrapper: Wrapper,
    queryClient,
  };
}

describe("useCancelBooking", () => {
  beforeEach(() => {
    mockedCancelBooking.mockReset();
  });

  it("should cancel the requested booking", async () => {
    mockedCancelBooking.mockResolvedValue(
      cancelledBookingFixture
    );

    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useCancelBooking(),
      { wrapper }
    );

    await act(async () => {
      const response =
        await result.current.mutateAsync(
          bookingFixture.id
        );

      expect(response.status).toBe("cancelled");
    });

    expect(mockedCancelBooking).toHaveBeenCalledWith(
      bookingFixture.id
    );
  });

  it("should invalidate booking history and event inventory after cancellation", async () => {
    mockedCancelBooking.mockResolvedValue(
      cancelledBookingFixture
    );

    const { wrapper, queryClient } =
      createWrapper();

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useCancelBooking(),
      { wrapper }
    );

    await act(async () => {
      await result.current.mutateAsync(
        bookingFixture.id
      );
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: bookingQueryKeys.all,
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });

  it("should not automatically retry failed cancellations", async () => {
    mockedCancelBooking.mockRejectedValue(
      new Error("Network unavailable")
    );

    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useCancelBooking(),
      { wrapper }
    );

    await act(async () => {
      await expect(
        result.current.mutateAsync(
          bookingFixture.id
        )
      ).rejects.toThrow("Network unavailable");
    });

    expect(mockedCancelBooking).toHaveBeenCalledTimes(1);
  });

  it.each([400, 403, 404, 409])(
    "should refresh booking data after a %s response",
    async (status) => {
      mockedCancelBooking.mockRejectedValue({
        response: { status },
      });

      const { wrapper, queryClient } =
        createWrapper();

      const invalidateSpy = vi.spyOn(
        queryClient,
        "invalidateQueries"
      );

      const { result } = renderHook(
        () => useCancelBooking(),
        { wrapper }
      );

      await act(async () => {
        await expect(
          result.current.mutateAsync(
            bookingFixture.id
          )
        ).rejects.toMatchObject({
          response: { status },
        });
      });

      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: bookingQueryKeys.all,
      });
    }
  );

  it("should refresh bookings after an uncertain cancellation outcome", async () => {
    mockedCancelBooking.mockRejectedValue(
      new Error("Network unavailable")
    );

    const { wrapper, queryClient } =
      createWrapper();

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useCancelBooking(),
      { wrapper }
    );

    await act(async () => {
      await expect(
        result.current.mutateAsync(
          bookingFixture.id
        )
      ).rejects.toThrow();
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: bookingQueryKeys.all,
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });
});