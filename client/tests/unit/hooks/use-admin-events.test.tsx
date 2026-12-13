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

import {
  createEvent,
  updateEvent,
  deleteEvent,
  addEventSeats,
} from "../../../src/api/admin-events.api";

import {
  useCreateEvent,
  useUpdateEvent,
  useDeleteEvent,
  useAddEventSeats,
} from "../../../src/hooks/useAdminEvents";

import { eventQueryKeys } from "../../../src/api/event-query-keys";
import { bookingQueryKeys } from "../../../src/api/booking-query-keys";

import { eventFixture } from "../../mocks/event.fixture";

vi.mock("../../../src/api/admin-events.api", () => ({
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addEventSeats: vi.fn(),
}));

const eventInput = {
  eventCode: eventFixture.eventCode,
  name: eventFixture.name,
  venue: eventFixture.venue,
  category: eventFixture.category,
  eventDate: eventFixture.eventDate,
  ticketPrice: eventFixture.ticketPrice,
  availableSeats: eventFixture.availableSeats,
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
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

describe("Admin Event Mutations", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("should create an event", async () => {
    vi.mocked(createEvent).mockResolvedValue(
      eventFixture
    );

    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useCreateEvent(),
      { wrapper }
    );

    await act(async () => {
      await result.current.mutateAsync(eventInput);
    });

   expect(createEvent).toHaveBeenCalledWith(
  eventInput,
  expect.objectContaining({
    client: expect.any(QueryClient),
  })
);
  });

  it("should invalidate event queries after creation", async () => {
    vi.mocked(createEvent).mockResolvedValue(
      eventFixture
    );

    const { wrapper, queryClient } = createWrapper();

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useCreateEvent(),
      { wrapper }
    );

    await act(async () => {
      await result.current.mutateAsync(eventInput);
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });

  it("should update an event", async () => {
    vi.mocked(updateEvent).mockResolvedValue(
      eventFixture
    );

    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useUpdateEvent(),
      { wrapper }
    );

    await act(async () => {
      await result.current.mutateAsync({
        eventId: eventFixture.id,
        input: { name: "Updated Event" },
      });
    });

    expect(updateEvent).toHaveBeenCalledWith(
      eventFixture.id,
      { name: "Updated Event" }
    );
  });

  it("should refresh events and booking history after an update", async () => {
    vi.mocked(updateEvent).mockResolvedValue(
      eventFixture
    );

    const { wrapper, queryClient } = createWrapper();

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useUpdateEvent(),
      { wrapper }
    );

    await act(async () => {
      await result.current.mutateAsync({
        eventId: eventFixture.id,
        input: { name: "Updated Event" },
      });
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: bookingQueryKeys.all,
    });
  });

  it("should delete an event and refresh event queries", async () => {
    vi.mocked(deleteEvent).mockResolvedValue(
      undefined
    );

    const { wrapper, queryClient } = createWrapper();

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useDeleteEvent(),
      { wrapper }
    );

    await act(async () => {
      await result.current.mutateAsync(
        eventFixture.id
      );
    });

  expect(deleteEvent).toHaveBeenCalledWith(
  eventFixture.id,
  expect.objectContaining({
    client: expect.any(QueryClient),
  })
);

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });

  it("should add seats and refresh inventory", async () => {
    vi.mocked(addEventSeats).mockResolvedValue({
      ...eventFixture,
      availableSeats: 150,
    });

    const { wrapper, queryClient } = createWrapper();

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useAddEventSeats(),
      { wrapper }
    );

    await act(async () => {
      await result.current.mutateAsync({
        eventId: eventFixture.id,
        seats: 50,
      });
    });

    expect(addEventSeats).toHaveBeenCalledWith(
      eventFixture.id,
      { seats: 50 }
    );

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });

  it("should not retry a failed event creation", async () => {
    vi.mocked(createEvent).mockRejectedValue(
      new Error("Network unavailable")
    );

    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useCreateEvent(),
      { wrapper }
    );

    await act(async () => {
      await expect(
        result.current.mutateAsync(eventInput)
      ).rejects.toThrow("Network unavailable");
    });
expect(createEvent).toHaveBeenCalledTimes(1);
  });

  it("should refresh inventory after a seat conflict", async () => {
    vi.mocked(addEventSeats).mockRejectedValue({
      response: { status: 409 },
    });

    const { wrapper, queryClient } = createWrapper();

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useAddEventSeats(),
      { wrapper }
    );

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          eventId: eventFixture.id,
          seats: 50,
        })
      ).rejects.toMatchObject({
        response: { status: 409 },
      });
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });

  it("should refresh events after an uncertain mutation outcome", async () => {
    vi.mocked(createEvent).mockRejectedValue(
      new Error("Network unavailable")
    );

    const { wrapper, queryClient } = createWrapper();

    const invalidateSpy = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const { result } = renderHook(
      () => useCreateEvent(),
      { wrapper }
    );

    await act(async () => {
      await expect(
        result.current.mutateAsync(eventInput)
      ).rejects.toThrow();
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });
});