import {
  describe,
  expect,
  it,
  beforeEach,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";

import { env } from "../../../src/config/env";

import {
  EventsPage,
} from "../../../src/pages/events/EventsPage";

import {
  eventFixture,
} from "../../mocks/event.fixture";

const BASE_URL = env.VITE_API_URL;

const danceEvent = {
  ...eventFixture,
  id: "22222222-2222-4222-8222-222222222222",
  eventCode: "DANCE001",
  name: "Dance Festival",
  category: "Dance",
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 30_000,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <EventsPage />
    </QueryClientProvider>
  );
}

describe("Event Search Integration", () => {
  beforeEach(() => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json({
          success: true,
          data: [eventFixture, danceEvent],
        })
      )
    );
  });

  it("should display upcoming events initially", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "Music Festival",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Dance Festival",
      })
    ).toBeInTheDocument();
  });

  it("should search events by name", async () => {
    const user = userEvent.setup();

    server.use(
      http.get(
        `${BASE_URL}/events/search`,
        ({ request }) => {
          const params = new URL(
            request.url
          ).searchParams;

          expect(params.get("name")).toBe(
            "Dance"
          );

          return HttpResponse.json({
            success: true,
            data: [danceEvent],
          });
        }
      )
    );

    renderPage();

    await screen.findByRole("heading", {
      name: "Music Festival",
    });

    await user.type(
      screen.getByLabelText("Event name"),
      "Dance"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    expect(
      await screen.findByText("1 matching event")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Dance Festival",
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", {
        name: "Music Festival",
      })
    ).not.toBeInTheDocument();
  });

  it("should support multiple filters together", async () => {
    const user = userEvent.setup();

    server.use(
      http.get(
        `${BASE_URL}/events/search`,
        ({ request }) => {
          const params = new URL(
            request.url
          ).searchParams;

          expect(params.get("venue")).toBe(
            "Ahmedabad"
          );

          expect(params.get("category")).toBe(
            "Concert"
          );

          expect(params.get("minPrice")).toBe("0");

          expect(params.get("maxPrice")).toBe(
            "500"
          );

          return HttpResponse.json({
            success: true,
            data: [eventFixture],
          });
        }
      )
    );

    renderPage();

    await user.type(
      screen.getByLabelText("Venue"),
      "Ahmedabad"
    );

    await user.type(
      screen.getByLabelText("Category"),
      "Concert"
    );

    await user.type(
      screen.getByLabelText("Minimum price (₹)"),
      "0"
    );

    await user.type(
      screen.getByLabelText("Maximum price (₹)"),
      "500"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    expect(
      await screen.findByText("1 matching event")
    ).toBeInTheDocument();
  });

  it("should display an empty search result", async () => {
    const user = userEvent.setup();

    server.use(
      http.get(`${BASE_URL}/events/search`, () =>
        HttpResponse.json({
          success: true,
          data: [],
        })
      )
    );

    renderPage();

    await user.type(
      screen.getByLabelText("Event name"),
      "Unknown Event"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    expect(
      await screen.findByText(
        "No matching events"
      )
    ).toBeInTheDocument();
  });

  it("should restore upcoming events after clearing filters", async () => {
    const user = userEvent.setup();

    server.use(
      http.get(`${BASE_URL}/events/search`, () =>
        HttpResponse.json({
          success: true,
          data: [danceEvent],
        })
      )
    );

    renderPage();

    await screen.findByRole("heading", {
      name: "Music Festival",
    });

    await user.type(
      screen.getByLabelText("Event name"),
      "Dance"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    await screen.findByText("1 matching event");

    await user.click(
      screen.getByRole("button", {
        name: "Clear Filters",
      })
    );

    expect(
      await screen.findByText(
        "2 upcoming events"
      )
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Music Festival",
      })
    ).toBeInTheDocument();
  });

  it("should not call search API when filters are empty", async () => {
    const user = userEvent.setup();

    let searchRequests = 0;

    server.use(
      http.get(`${BASE_URL}/events/search`, () => {
        searchRequests += 1;

        return HttpResponse.json({
          success: true,
          data: [],
        });
      })
    );

    renderPage();

    await screen.findByText("2 upcoming events");

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    expect(
      screen.getByText("2 upcoming events")
    ).toBeInTheDocument();

    expect(searchRequests).toBe(0);
  });

  it("should display search API errors", async () => {
    const user = userEvent.setup();

    server.use(
      http.get(`${BASE_URL}/events/search`, () =>
        HttpResponse.json(
          { success: false },
          { status: 500 }
        )
      )
    );

    renderPage();

    await user.type(
      screen.getByLabelText("Event name"),
      "Music"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to load events"
    );
  });

  it("should retry the failed search instead of upcoming events", async () => {
    const user = userEvent.setup();

    let searchRequests = 0;

    server.use(
      http.get(
        `${BASE_URL}/events/search`,
        ({ request }) => {
          searchRequests += 1;

          expect(
            new URL(request.url)
              .searchParams.get("name")
          ).toBe("Music");

          if (searchRequests === 1) {
            return HttpResponse.json(
              { success: false },
              { status: 500 }
            );
          }

          return HttpResponse.json({
            success: true,
            data: [eventFixture],
          });
        }
      )
    );

    renderPage();

    await user.type(
      screen.getByLabelText("Event name"),
      "Music"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    await user.click(
      await screen.findByRole("button", {
        name: "Retry",
      })
    );

    expect(
      await screen.findByText("1 matching event")
    ).toBeInTheDocument();

    expect(searchRequests).toBe(2);
  });
});