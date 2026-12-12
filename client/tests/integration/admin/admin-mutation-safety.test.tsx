import type { ReactNode } from "react";

import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  act,
  renderHook,
} from "@testing-library/react";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";
import { eventFixture } from "../../mocks/event.fixture";

import { env } from "../../../src/config/env";

import {
  useCreateEvent,
  useUpdateEvent,
  useDeleteEvent,
  useAddEventSeats,
} from "../../../src/hooks/useAdminEvents";

import { eventQueryKeys } from "../../../src/api/event-query-keys";

const BASE_URL = `${env.VITE_API_URL}/events`;

const createInput = {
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
    invalidateSpy,
  };
}

describe("Admin Mutation Safety", () => {
  it("should refresh events after uncertain creation", async () => {
    const requestSpy = vi.fn();

    server.use(
      http.post(BASE_URL, () => {
        requestSpy();
        return HttpResponse.error();
      })
    );

    const { wrapper, invalidateSpy } =
      createWrapper();

    const { result } = renderHook(
      () => useCreateEvent(),
      { wrapper }
    );

    await act(async () => {
      await expect(
        result.current.mutateAsync(createInput)
      ).rejects.toBeDefined();
    });

    expect(requestSpy).toHaveBeenCalledTimes(1);

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });

  it("should refresh events after uncertain updates", async () => {
    server.use(
      http.put(
        `${BASE_URL}/${eventFixture.id}`,
        () =>
          HttpResponse.json(
            { success: false },
            { status: 503 }
          )
      )
    );

    const { wrapper, invalidateSpy } =
      createWrapper();

    const { result } = renderHook(
      () => useUpdateEvent(),
      { wrapper }
    );

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          eventId: eventFixture.id,
          input: {
            name: "Updated Event",
          },
        })
      ).rejects.toBeDefined();
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });

  it("should refresh events after uncertain deletion", async () => {
    server.use(
      http.delete(
        `${BASE_URL}/${eventFixture.id}`,
        () => HttpResponse.error()
      )
    );

    const { wrapper, invalidateSpy } =
      createWrapper();

    const { result } = renderHook(
      () => useDeleteEvent(),
      { wrapper }
    );

    await act(async () => {
      await expect(
        result.current.mutateAsync(eventFixture.id)
      ).rejects.toBeDefined();
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });

  it("should never retry uncertain seat additions", async () => {
    const requestSpy = vi.fn();

    server.use(
      http.post(
        `${BASE_URL}/${eventFixture.id}/add-seats`,
        () => {
          requestSpy();
          return HttpResponse.error();
        }
      )
    );

    const { wrapper, invalidateSpy } =
      createWrapper();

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
      ).rejects.toBeDefined();
    });

    expect(requestSpy).toHaveBeenCalledTimes(1);

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: eventQueryKeys.all,
    });
  });

  it.each([404, 409])(
    "should refresh inventory after HTTP %s",
    async (status) => {
      server.use(
        http.post(
          `${BASE_URL}/${eventFixture.id}/add-seats`,
          () =>
            HttpResponse.json(
              { success: false },
              { status }
            )
        )
      );

      const { wrapper, invalidateSpy } =
        createWrapper();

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
        ).rejects.toBeDefined();
      });

      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: eventQueryKeys.all,
      });
    }
  );

  it.each([400, 401, 403])(
    "should not refresh inventory after HTTP %s",
    async (status) => {
      server.use(
        http.post(
          `${BASE_URL}/${eventFixture.id}/add-seats`,
          () =>
            HttpResponse.json(
              { success: false },
              { status }
            )
        )
      );

      const { wrapper, invalidateSpy } =
        createWrapper();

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
        ).rejects.toBeDefined();
      });

      expect(invalidateSpy).not.toHaveBeenCalled();
    }
  );

  it("should invalidate upcoming and search caches after success", async () => {
    server.use(
      http.post(
        `${BASE_URL}/${eventFixture.id}/add-seats`,
        () =>
          HttpResponse.json({
            success: true,
            data: {
              ...eventFixture,
              availableSeats: 150,
            },
          })
      )
    );

    const { wrapper, queryClient } =
      createWrapper();

    const upcomingKey = eventQueryKeys.upcoming();

    const searchKey = eventQueryKeys.search({
      category: "Concert",
    });

    queryClient.setQueryData(
      upcomingKey,
      [eventFixture]
    );

    queryClient.setQueryData(
      searchKey,
      [eventFixture]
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

    expect(
      queryClient.getQueryState(upcomingKey)
        ?.isInvalidated
    ).toBe(true);

    expect(
      queryClient.getQueryState(searchKey)
        ?.isInvalidated
    ).toBe(true);
  });
});