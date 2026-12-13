import {
  describe,
  expect,
  it,vi
} from "vitest";

import {
  render,
  screen,
  within,waitFor
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router-dom";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import {
  http,
  HttpResponse,
  delay,
} from "msw";

import { server } from "../../mocks/server";
import { env } from "../../../src/config/env";

import { ManageEventsPage } from "../../../src/pages/admin/ManageEventsPage";

import { eventFixture } from "../../mocks/event.fixture";

const BASE_URL = env.VITE_API_URL;

const soldOutEvent = {
  ...eventFixture,
  id: "22222222-2222-4222-8222-222222222222",
  eventCode: "TECH001",
  name: "Tech Summit",
  category: "Technology",
  availableSeats: 0,
};

function mockEvents(
  events = [eventFixture, soldOutEvent]
) {
  server.use(
    http.get(`${BASE_URL}/events`, () =>
      HttpResponse.json({
        success: true,
        data: events,
      })
    )
  );
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 30_000,
      },
      mutations: {
        retry: false,
      },
    },
  });

  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <ManageEventsPage />
      </QueryClientProvider>
    </MemoryRouter>
  );
}

describe("Manage Events Dashboard", () => {
  it("should display the page heading and create event link", async () => {
    mockEvents();

    renderPage();

    expect(
      screen.getByRole("heading", {
        name: "Manage Events",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "Create Event",
      })
    ).toHaveAttribute(
      "href",
      "/admin/events/create"
    );

    await screen.findByText("Music Festival");
  });

  it("should display upcoming events", async () => {
    mockEvents();

    renderPage();

    expect(
      await screen.findAllByRole("article")
    ).toHaveLength(2);
  });

  it("should display event summary statistics", async () => {
    mockEvents();

    renderPage();

    const summary = await screen.findByRole(
      "region",
      { name: "Event summary" }
    );

    expect(
      within(summary).getByText("Upcoming events")
    ).toBeInTheDocument();

    expect(within(summary).getByText("2"))
      .toBeInTheDocument();

    expect(within(summary).getByText("100"))
      .toBeInTheDocument();

    expect(within(summary).getByText("1"))
      .toBeInTheDocument();
  });

  it("should display loading feedback", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, async () => {
        await delay(200);

        return HttpResponse.json({
          success: true,
          data: [],
        });
      })
    );

    renderPage();

    expect(screen.getByRole("status"))
      .toHaveTextContent("Loading events");

    await screen.findByRole("heading", {
      name: "No upcoming events",
    });
  });

  it("should display an empty state", async () => {
    mockEvents([]);

    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "No upcoming events",
      })
    ).toBeInTheDocument();
  });

  it("should display API errors", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json(
          { success: false },
          { status: 500 }
        )
      )
    );

    renderPage();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Unable to load events");
  });

  it("should retry failed event requests", async () => {
    const user = userEvent.setup();

    let requests = 0;

    server.use(
      http.get(`${BASE_URL}/events`, () => {
        requests += 1;

        if (requests === 1) {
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

    await screen.findByRole("alert");

    await user.click(
      screen.getByRole("button", {
        name: "Retry",
      })
    );

    expect(
      await screen.findByText("Music Festival")
    ).toBeInTheDocument();

    expect(requests).toBe(2);
  });

  it("should search events using the existing search API", async () => {
    const user = userEvent.setup();

    mockEvents();

    server.use(
      http.get(
        `${BASE_URL}/events/search`,
        ({ request }) => {
          const url = new URL(request.url);

          expect(url.searchParams.get("name"))
            .toBe("Tech");

          return HttpResponse.json({
            success: true,
            data: [soldOutEvent],
          });
        }
      )
    );

    renderPage();

    await screen.findAllByRole("article");

    await user.type(
      screen.getByLabelText("Event name"),
      "Tech"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    expect(
      await screen.findByText("1 matching event")
    ).toBeInTheDocument();

    expect(screen.getAllByRole("article"))
      .toHaveLength(1);

    expect(screen.getByText("Tech Summit"))
      .toBeInTheDocument();

    expect(screen.queryByText("Music Festival"))
      .not.toBeInTheDocument();
  });

  it("should restore upcoming events after clearing filters", async () => {
    const user = userEvent.setup();

    mockEvents();

    server.use(
      http.get(`${BASE_URL}/events/search`, () =>
        HttpResponse.json({
          success: true,
          data: [soldOutEvent],
        })
      )
    );

    renderPage();

    await screen.findAllByRole("article");

    await user.type(
      screen.getByLabelText("Event name"),
      "Tech"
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
      await screen.findAllByRole("article")
    ).toHaveLength(2);
  });

  it("should display an empty search result", async () => {
    const user = userEvent.setup();

    mockEvents();

    server.use(
      http.get(`${BASE_URL}/events/search`, () =>
        HttpResponse.json({
          success: true,
          data: [],
        })
      )
    );

    renderPage();

    await screen.findAllByRole("article");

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
      await screen.findByRole("heading", {
        name: "No matching events",
      })
    ).toBeInTheDocument();
  });

  it("should refresh event inventory", async () => {
    const user = userEvent.setup();

    mockEvents([eventFixture]);

    renderPage();

    await screen.findByRole("article");

    mockEvents([
      {
        ...eventFixture,
        availableSeats: 150,
      },
    ]);

    await user.click(
      screen.getByRole("button", {
        name: "Refresh events",
      })
    );

    expect(
      await screen.findByText("150 seats available")
    ).toBeInTheDocument();
  });

  it("should preserve existing events after a failed refresh", async () => {
    const user = userEvent.setup();

    mockEvents([eventFixture]);

    renderPage();

    await screen.findByRole("article");

    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json(
          { success: false },
          { status: 500 }
        )
      )
    );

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

    expect(screen.getByRole("article"))
      .toBeInTheDocument();
  });
  it("should open the delete confirmation dialog", async () => {
  const user = userEvent.setup();

  mockEvents([eventFixture]);

  renderPage();

  const card = await screen.findByRole("article");

  await user.click(
    within(card).getByRole("button", {
      name: "Delete",
    })
  );

  expect(
    screen.getByRole("dialog")
  ).toBeInTheDocument();
});

it("should remove a deleted event from the dashboard", async () => {
  const user = userEvent.setup();

  let events = [eventFixture];

  server.use(
    http.get(`${BASE_URL}/events`, () =>
      HttpResponse.json({
        success: true,
        data: events,
      })
    ),

    http.delete(
      `${BASE_URL}/events/${eventFixture.id}`,
      () => {
        events = [];

        return HttpResponse.json({
          success: true,
        });
      }
    )
  );

  renderPage();

  const card = await screen.findByRole("article");

  await user.click(
    within(card).getByRole("button", { name: "Delete" })
  );

  await user.click(
    within(screen.getByRole("dialog")).getByRole(
      "button",
      { name: "Delete Event" }
    )
  );

  expect(
    await screen.findByText("Event deleted successfully.")
  ).toBeInTheDocument();

  expect(screen.queryByRole("article"))
    .not.toBeInTheDocument();
});

it("should open the add seats dialog", async () => {
  const user = userEvent.setup();

  mockEvents([eventFixture]);

  renderPage();

  const card = await screen.findByRole("article");

  await user.click(
    within(card).getByRole("button", {
      name: "Add Seats",
    })
  );

  expect(
    screen.getByLabelText("Additional seats")
  ).toBeInTheDocument();
});

it("should refresh inventory after adding seats", async () => {
  const user = userEvent.setup();

  let event = { ...eventFixture };

  server.use(
    http.get(`${BASE_URL}/events`, () =>
      HttpResponse.json({
        success: true,
        data: [event],
      })
    ),

    http.post(
      `${BASE_URL}/events/${eventFixture.id}/add-seats`,
      () => {
        event = {
          ...event,
          availableSeats: 150,
        };

        return HttpResponse.json({
          success: true,
          data: event,
        });
      }
    )
  );

  renderPage();

  const card = await screen.findByRole("article");

  await user.click(
    within(card).getByRole("button", {
      name: "Add Seats",
    })
  );

  const dialog = screen.getByRole("dialog");

  const input = within(dialog).getByLabelText(
    "Additional seats"
  );

  await user.clear(input);
  await user.type(input, "50");

  await user.click(
    within(dialog).getByRole("button", {
      name: "Add Seats",
    })
  );

  expect(
    await screen.findByText("150 seats available")
  ).toBeInTheDocument();

  expect(
    screen.getByText("Seats added successfully.")
  ).toBeInTheDocument();
});

it("should cancel deletion without modifying inventory", async () => {
  const user = userEvent.setup();
  const deleteSpy = vi.fn();

  mockEvents([eventFixture]);

  server.use(
    http.delete(
      `${BASE_URL}/events/${eventFixture.id}`,
      () => {
        deleteSpy();

        return HttpResponse.json({
          success: true,
        });
      }
    )
  );

  renderPage();

  const card = await screen.findByRole("article");

  await user.click(
    within(card).getByRole("button", {
      name: "Delete",
    })
  );

  await user.click(
    within(screen.getByRole("dialog")).getByRole(
      "button",
      { name: "Cancel" }
    )
  );

  await waitFor(() => {
    expect(screen.queryByRole("dialog"))
      .not.toBeInTheDocument();
  });

  expect(deleteSpy).not.toHaveBeenCalled();
  expect(screen.getByRole("article"))
    .toBeInTheDocument();
});
});