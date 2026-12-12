import {
  describe,
  expect,
  it,
} from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import userEvent from "@testing-library/user-event";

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

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <EventsPage />
    </QueryClientProvider>
  );
}

describe("Events Dashboard", () => {
  it("should display the events page heading", () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json({
          success: true,
          data: [],
        })
      )
    );

    renderPage();

    expect(
      screen.getByRole("heading", {
        name: "Discover Events",
      })
    ).toBeInTheDocument();
  });

  it("should fetch and display upcoming events", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json({
          success: true,
          data: [
            eventFixture,
            {
              ...eventFixture,
              id: "22222222-2222-4222-8222-222222222222",
              eventCode: "TECH001",
              name: "Tech Summit",
              category: "Technology",
            },
          ],
        })
      )
    );

    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "Music Festival",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Tech Summit",
      })
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(2);
  });

  it("should display the number of upcoming events", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json({
          success: true,
          data: [eventFixture],
        })
      )
    );

    renderPage();

    expect(
      await screen.findByText("1 upcoming event")
    ).toBeInTheDocument();
  });

  it("should display a loading state", async () => {
    let resolveRequest!: () => void;

    const pendingRequest = new Promise<void>(
      (resolve) => {
        resolveRequest = resolve;
      }
    );

    server.use(
      http.get(`${BASE_URL}/events`, async () => {
        await pendingRequest;

        return HttpResponse.json({
          success: true,
          data: [eventFixture],
        });
      })
    );

    renderPage();

    try {
      expect(
        screen.getByRole("status")
      ).toHaveTextContent("Loading events...");
    } finally {
      resolveRequest();
    }

    expect(
      await screen.findByRole("heading", {
        name: "Music Festival",
      })
    ).toBeInTheDocument();
  });

  it("should display an empty state", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json({
          success: true,
          data: [],
        })
      )
    );

    renderPage();

    expect(
      await screen.findByText(
        "No upcoming events"
      )
    ).toBeInTheDocument();
  });

  it("should display an error when fetching fails", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json(
          {
            success: false,
          },
          { status: 500 }
        )
      )
    );

    renderPage();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to load events"
    );

    expect(
      screen.getByRole("button", {
        name: "Retry",
      })
    ).toBeInTheDocument();
  });

  it("should retry fetching after an error", async () => {
    const user = userEvent.setup();

    let requestCount = 0;

    server.use(
      http.get(`${BASE_URL}/events`, () => {
        requestCount += 1;

        if (requestCount === 1) {
          return HttpResponse.json(
            { success: false },
            { status: 500 }
          );
        }

        return HttpResponse.json({
          success: true,
          data: [eventFixture],
        });
      })
    );

    renderPage();

    const retryButton =
      await screen.findByRole("button", {
        name: "Retry",
      });

    await user.click(retryButton);

    expect(
      await screen.findByRole("heading", {
        name: "Music Festival",
      })
    ).toBeInTheDocument();

    expect(requestCount).toBe(2);
  });

  it("should display sold-out events correctly", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json({
          success: true,
          data: [
            {
              ...eventFixture,
              availableSeats: 0,
            },
          ],
        })
      )
    );

    renderPage();

    const card = await screen.findByRole(
      "article"
    );

    expect(
      within(card).getByRole("button", {
        name: "Sold Out",
      })
    ).toBeDisabled();
  });
  it("should preserve loaded events when a background refresh fails", async () => {
  const user = userEvent.setup();

  let requestCount = 0;

  server.use(
    http.get(`${BASE_URL}/events`, () => {
      requestCount += 1;

      if (requestCount > 1) {
        return HttpResponse.json(
          { success: false },
          { status: 500 }
        );
      }

      return HttpResponse.json({
        success: true,
        data: [eventFixture],
      });
    })
  );

  renderPage();

  await screen.findByRole("heading", {
    name: "Music Festival",
  });

  await user.click(
    screen.getByRole("button", {
      name: "Refresh events",
    })
  );

  expect(
    await screen.findByRole("alert")
  ).toHaveTextContent(
    "Unable to refresh events"
  );

  expect(
    screen.getByRole("heading", {
      name: "Music Festival",
    })
  ).toBeInTheDocument();
});
it("should open the booking dialog for an available event", async () => {
  const user = userEvent.setup();

  server.use(
    http.get(`${BASE_URL}/events`, () =>
      HttpResponse.json({
        success: true,
        data: [eventFixture],
      })
    )
  );

  renderPage();

  const button = await screen.findByRole(
    "button",
    {
      name: "Book Tickets",
    }
  );

  expect(button).toBeEnabled();

  await user.click(button);

  expect(
    screen.getByRole("dialog")
  ).toBeInTheDocument();
});

it("should close the booking dialog when cancelled", async () => {
  const user = userEvent.setup();

  server.use(
    http.get(`${BASE_URL}/events`, () =>
      HttpResponse.json({
        success: true,
        data: [eventFixture],
      })
    )
  );

  renderPage();

  await user.click(
    await screen.findByRole("button", {
      name: "Book Tickets",
    })
  );

  await user.click(
    screen.getByRole("button", {
      name: "Cancel",
    })
  );

  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();
});
});