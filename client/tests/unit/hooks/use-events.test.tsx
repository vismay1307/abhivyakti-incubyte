import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  renderHook,
  waitFor,
} from "@testing-library/react";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import type { ReactNode } from "react";

import {
  getEvents,
  searchEvents,
} from "../../../src/api/events.api";

import {
  useEvents,
  useSearchEvents,
} from "../../../src/hooks/useEvents.ts";

import {
  eventQueryKeys,
} from "../../../src/api/event-query-keys";

import {
  eventFixture,
} from "../../mocks/event.fixture";

vi.mock("../../../src/api/events.api", () => ({
  getEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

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
    Wrapper,
    queryClient,
  };
}

describe("Event Query Hooks", () => {
  it("should fetch upcoming events", async () => {
    vi.mocked(getEvents).mockResolvedValue([
      eventFixture,
    ]);

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useEvents(),
      { wrapper: Wrapper }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual([
      eventFixture,
    ]);
  });

  it("should expose loading state", () => {
    vi.mocked(getEvents).mockImplementation(
      () => new Promise(() => {})
    );

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useEvents(),
      { wrapper: Wrapper }
    );

    expect(result.current.isPending).toBe(true);
  });

  it("should expose API errors", async () => {
    const error = new Error("Server unavailable");

    vi.mocked(getEvents).mockRejectedValue(error);

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useEvents(),
      { wrapper: Wrapper }
    );

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBe(error);
  });

  it("should cache upcoming events", async () => {
    vi.mocked(getEvents).mockResolvedValue([
      eventFixture,
    ]);

    const { Wrapper, queryClient } =
      createWrapper();

    const { result } = renderHook(
      () => useEvents(),
      { wrapper: Wrapper }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(
      queryClient.getQueryData(
        eventQueryKeys.upcoming()
      )
    ).toEqual([eventFixture]);
  });

  it("should pass an AbortSignal to the API", async () => {
    vi.mocked(getEvents).mockResolvedValue([]);

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useEvents(),
      { wrapper: Wrapper }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(getEvents).toHaveBeenCalledWith(
      expect.objectContaining({
        aborted: false,
      })
    );
  });

  it("should search events using provided filters", async () => {
    vi.mocked(searchEvents).mockResolvedValue([
      eventFixture,
    ]);

    const { Wrapper } = createWrapper();

    const filters = {
      name: "Music",
    };

    const { result } = renderHook(
      () => useSearchEvents(filters),
      { wrapper: Wrapper }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(searchEvents).toHaveBeenCalledWith(
      filters,
      expect.objectContaining({
        aborted: false,
      })
    );

    expect(result.current.data).toEqual([
      eventFixture,
    ]);
  });

  it("should not fetch when the query is disabled", () => {
    vi.mocked(searchEvents).mockClear();

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useSearchEvents({}, false),
      { wrapper: Wrapper }
    );

    expect(result.current.fetchStatus).toBe(
      "idle"
    );

    expect(searchEvents).not.toHaveBeenCalled();
  });

  it("should not fetch upcoming events when disabled", () => {
    vi.mocked(getEvents).mockClear();

    const { Wrapper } = createWrapper();

    const { result } = renderHook(
      () => useEvents(false),
      { wrapper: Wrapper }
    );

    expect(result.current.fetchStatus).toBe(
      "idle"
    );

    expect(getEvents).not.toHaveBeenCalled();
  });

  it("should cache different searches separately", async () => {
    const musicEvent = {
      ...eventFixture,
      name: "Music Festival",
    };

    const danceEvent = {
      ...eventFixture,
      name: "Dance Festival",
    };

    vi.mocked(searchEvents).mockImplementation(
      async (filters) =>
        filters.name === "Music"
          ? [musicEvent]
          : [danceEvent]
    );

    const { Wrapper, queryClient } =
      createWrapper();

    const { result, rerender } = renderHook(
      ({ name }) => useSearchEvents({ name }),
      {
        wrapper: Wrapper,
        initialProps: {
          name: "Music",
        },
      }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual([
        musicEvent,
      ]);
    });

    rerender({
      name: "Dance",
    });

    await waitFor(() => {
      expect(result.current.data).toEqual([
        danceEvent,
      ]);
    });

    expect(
      queryClient.getQueryData(
        eventQueryKeys.search({
          name: "Music",
        })
      )
    ).toEqual([musicEvent]);

    expect(
      queryClient.getQueryData(
        eventQueryKeys.search({
          name: "Dance",
        })
      )
    ).toEqual([danceEvent]);
  });
});