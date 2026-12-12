import {
  describe,
  expect,
  it,
  vi,
  afterEach,
} from "vitest";

import {
  act,
  renderHook,
} from "@testing-library/react";

import {
  useEventAvailability,
} from "../../../src/hooks/useEventAvailability.tsx";

import {
  eventFixture,
} from "../../mocks/event.fixture";

describe("useEventAvailability", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("should return the current availability", () => {
    vi.useFakeTimers();

    vi.setSystemTime(
      new Date("2027-01-01T10:00:00.000Z")
    );

    const { result } = renderHook(() =>
      useEventAvailability(eventFixture)
    );

    expect(result.current).toBe("available");
  });

  it("should automatically mark an event as started", () => {
    vi.useFakeTimers();

    vi.setSystemTime(
      new Date("2027-01-01T10:00:00.000Z")
    );

    const { result } = renderHook(() =>
      useEventAvailability({
        ...eventFixture,
        eventDate: "2027-01-01T10:00:05.000Z",
      })
    );

    expect(result.current).toBe("available");

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current).toBe("started");
  });

  it("should update when available seats change", () => {
    const { result, rerender } = renderHook(
      ({ event }) => useEventAvailability(event),
      {
        initialProps: {
          event: eventFixture,
        },
      }
    );

    expect(result.current).toBe("available");

    rerender({
      event: {
        ...eventFixture,
        availableSeats: 0,
      },
    });

    expect(result.current).toBe("sold-out");
  });

  it("should clean up timers on unmount", () => {
    vi.useFakeTimers();

    vi.setSystemTime(
      new Date("2027-01-01T10:00:00.000Z")
    );

    const { unmount } = renderHook(() =>
      useEventAvailability({
        ...eventFixture,
        eventDate: "2027-01-01T10:00:05.000Z",
      })
    );

    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});