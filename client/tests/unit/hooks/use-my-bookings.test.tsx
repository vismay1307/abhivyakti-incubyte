import type { ReactNode } from "react";

import {
  describe,
  expect,
  it,
  vi,
  beforeEach,
} from "vitest";

import {
  renderHook,
  waitFor,
} from "@testing-library/react";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { getMyBookings } from "../../../src/api/bookings.api";

import { bookingQueryKeys } from "../../../src/api/booking-query-keys";

import { useMyBookings } from "../../../src/hooks/useBookings";

import { bookingHistoryFixture } from "../../mocks/booking.fixture";

vi.mock("../../../src/api/bookings.api", () => ({
  getMyBookings: vi.fn(),
  bookEvent: vi.fn(),
  cancelBooking: vi.fn(),
}));

const mockedGetMyBookings = vi.mocked(getMyBookings);

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 30_000,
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

describe("useMyBookings", () => {
  beforeEach(() => {
    mockedGetMyBookings.mockReset();
  });

  it("should fetch the current user's bookings", async () => {
    mockedGetMyBookings.mockResolvedValue([
      bookingHistoryFixture,
    ]);

    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useMyBookings("user-123"),
      { wrapper }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual([
      bookingHistoryFixture,
    ]);

    expect(mockedGetMyBookings).toHaveBeenCalledTimes(1);
  });

  it("should store bookings under a user-specific query key", async () => {
    mockedGetMyBookings.mockResolvedValue([
      bookingHistoryFixture,
    ]);

    const { wrapper, queryClient } = createWrapper();

    const { result } = renderHook(
      () => useMyBookings("user-123"),
      { wrapper }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(
      queryClient.getQueryData(
        bookingQueryKeys.mine("user-123")
      )
    ).toEqual([bookingHistoryFixture]);

    expect(
      queryClient.getQueryData(
        bookingQueryKeys.mine("another-user")
      )
    ).toBeUndefined();
  });

  it("should not fetch bookings without a user ID", () => {
    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useMyBookings(undefined),
      { wrapper }
    );

    expect(result.current.fetchStatus).toBe("idle");

    expect(mockedGetMyBookings).not.toHaveBeenCalled();
  });

  it("should return an empty booking list", async () => {
    mockedGetMyBookings.mockResolvedValue([]);

    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useMyBookings("user-123"),
      { wrapper }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual([]);
  });

  it("should expose API errors", async () => {
    mockedGetMyBookings.mockRejectedValue(
      new Error("Unable to fetch bookings")
    );

    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useMyBookings("user-123"),
      { wrapper }
    );

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error?.message).toBe(
      "Unable to fetch bookings"
    );
  });

  it("should not reuse another user's booking data", async () => {
    mockedGetMyBookings
      .mockResolvedValueOnce([bookingHistoryFixture])
      .mockResolvedValueOnce([]);

    const { wrapper } = createWrapper();

    const { result, rerender } = renderHook(
      ({ userId }) => useMyBookings(userId),
      {
        wrapper,
        initialProps: {
          userId: "user-123",
        },
      }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toHaveLength(1);

    rerender({
      userId: "another-user",
    });

    await waitFor(() => {
      expect(result.current.data).toEqual([]);
    });
  });
});