import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  renderHook,
  act,
  waitFor,
} from "@testing-library/react";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import type { ReactNode } from "react";

import {
  useBookEvent,
} from "../../../src/hooks/useBookings.ts";

import {
  bookEvent,
} from "../../../src/api/bookings.api";

import {
  eventQueryKeys,
} from "../../../src/api/event-query-keys";

import {
  bookingQueryKeys,
} from "../../../src/api/booking-query-keys";

import {
  bookingFixture,
} from "../../mocks/booking.fixture";

vi.mock("../../../src/api/bookings.api", () => ({
  bookEvent: vi.fn(),
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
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
    Wrapper,
    queryClient,
  };
}

describe("useBookEvent", () => {
  it("should submit the selected event and quantity", async () => {
    vi.mocked(bookEvent).mockResolvedValue(
      bookingFixture
    );

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useBookEvent(),
      { wrapper: Wrapper }
    );

    await act(async () => {
      await result.current.mutateAsync({
        eventId: bookingFixture.eventId,
        tickets: 2,
      });
    });

    expect(bookEvent).toHaveBeenCalledWith(
      bookingFixture.eventId,
      { tickets: 2 }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(
      bookingFixture
    );
  });

  it("should invalidate events and bookings after success", async () => {
    vi.mocked(bookEvent).mockResolvedValue(
      bookingFixture
    );

    const { Wrapper, queryClient } =
      createWrapper();

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useBookEvent(),
      { wrapper: Wrapper }
    );

    await act(async () => {
      await result.current.mutateAsync({
        eventId: bookingFixture.eventId,
        tickets: 2,
      });
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: bookingQueryKeys.all,
    });
  });

  it("should expose booking failures without automatically retrying", async () => {
    vi.mocked(bookEvent).mockClear();

    const error = new Error("Booking failed");

    vi.mocked(bookEvent).mockRejectedValue(error);

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useBookEvent(),
      { wrapper: Wrapper }
    );

    act(() => {
      result.current.mutate({
        eventId: bookingFixture.eventId,
        tickets: 2,
      });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBe(error);

    expect(bookEvent).toHaveBeenCalledOnce();
  });

  it("should refresh event inventory after a conflict", async () => {
    vi.mocked(bookEvent).mockRejectedValue({
      response: {
        status: 409,
      },
    });

    const { Wrapper, queryClient } =
      createWrapper();

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useBookEvent(),
      { wrapper: Wrapper }
    );

    act(() => {
      result.current.mutate({
        eventId: bookingFixture.eventId,
        tickets: 2,
      });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });
it.each([
  new Error("Network unavailable"),
  { response: { status: 500 } },
  { response: { status: 503 } },
])(
  "should refresh booking history after an uncertain booking outcome",
  async (error) => {
    vi.mocked(bookEvent).mockRejectedValueOnce(error);

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
        mutations: {
          retry: false,
        },
      },
    });

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useBookEvent(),
      {
        wrapper: ({ children }) => (
          <QueryClientProvider client={queryClient}>
            {children}
          </QueryClientProvider>
        ),
      }
    );

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          eventId: "event-123",
          tickets: 2,
        })
      ).rejects.toBeDefined();
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: bookingQueryKeys.all,
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  }
);
});