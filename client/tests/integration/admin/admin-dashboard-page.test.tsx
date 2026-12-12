import { describe, expect, it } from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router-dom";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { http, HttpResponse, delay } from "msw";

import { server } from "../../mocks/server";
import { eventFixture } from "../../mocks/event.fixture";
import { env } from "../../../src/config/env";

import { AdminDashboardPage } from "../../../src/pages/admin/AdminDashboardPage";

const URL = `${env.VITE_API_URL}/events`;

const events = [
  eventFixture,
  {
    ...eventFixture,
    id: "event-2",
    name: "Tech Summit",
    eventCode: "TECH001",
    availableSeats: 50,
    eventDate: "2099-01-16T12:00:00.000Z",
  },
  {
    ...eventFixture,
    id: "event-3",
    name: "Dance Festival",
    eventCode: "DANCE001",
    availableSeats: 0,
    eventDate: "2099-01-17T12:00:00.000Z",
  },
];

function mockEvents(data = events) {
  server.use(
    http.get(URL, () =>
      HttpResponse.json({
        success: true,
        data,
      })
    )
  );
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <AdminDashboardPage />
      </QueryClientProvider>
    </MemoryRouter>
  );
}

describe("Admin Dashboard", () => {
  it("should display dashboard heading", async () => {
    mockEvents();

    renderPage();

    expect(
      screen.getByRole("heading", {
        name: "Admin Dashboard",
      })
    ).toBeInTheDocument();

    await screen.findByText("Music Festival");
  });

  it("should display correct inventory statistics", async () => {
    mockEvents();

    renderPage();

    const summary = await screen.findByRole(
      "region",
      { name: "Dashboard statistics" }
    );

    expect(within(summary).getByText("3"))
      .toBeInTheDocument();

    expect(within(summary).getByText("150"))
      .toBeInTheDocument();

    expect(within(summary).getByText("2"))
      .toBeInTheDocument();

    expect(within(summary).getByText("1"))
      .toBeInTheDocument();
  });

  it("should provide quick action links", async () => {
    mockEvents();

    renderPage();

    expect(
      screen.getByRole("link", { name: "Create Event" })
    ).toHaveAttribute("href", "/admin/events/create");

    expect(
      screen.getByRole("link", { name: "Manage Events" })
    ).toHaveAttribute("href", "/admin/events");

    await screen.findByText("Music Festival");
  });

  it("should display the next upcoming events", async () => {
    mockEvents([...events].reverse());

    renderPage();

    const list = await screen.findByRole(
      "list",
      { name: "Next upcoming events" }
    );

    const items = within(list).getAllByRole("listitem");

    expect(items).toHaveLength(3);

    expect(items[0]).toHaveTextContent("Music Festival");
    expect(items[1]).toHaveTextContent("Tech Summit");
    expect(items[2]).toHaveTextContent("Dance Festival");
  });

  it("should limit the upcoming preview to five events", async () => {
    mockEvents(
      Array.from({ length: 7 }, (_, index) => ({
        ...eventFixture,
        id: `event-${index}`,
        name: `Event ${index}`,
      }))
    );

    renderPage();

    const list = await screen.findByRole(
      "list",
      { name: "Next upcoming events" }
    );

    expect(
      within(list).getAllByRole("listitem")
    ).toHaveLength(5);
  });

  it("should display an empty dashboard", async () => {
    mockEvents([]);

    renderPage();

    expect(
      await screen.findByText("No upcoming events")
    ).toBeInTheDocument();
  });

  it("should display loading feedback", async () => {
    server.use(
      http.get(URL, async () => {
        await delay(200);

        return HttpResponse.json({
          success: true,
          data: events,
        });
      })
    );

    renderPage();

    expect(screen.getByRole("status"))
      .toHaveTextContent("Loading events");

    await screen.findByText("Music Festival");
  });

  it("should display API errors", async () => {
    server.use(
      http.get(URL, () =>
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

  it("should recover after retrying a failed request", async () => {
    const user = userEvent.setup();

    let requests = 0;

    server.use(
      http.get(URL, () => {
        requests += 1;

        if (requests === 1) {
          return HttpResponse.json(
            { success: false },
            { status: 500 }
          );
        }

        return HttpResponse.json({
          success: true,
          data: events,
        });
      })
    );

    renderPage();

    await screen.findByRole("alert");

    await user.click(
      screen.getByRole("button", { name: "Retry" })
    );

    expect(
      await screen.findByText("Music Festival")
    ).toBeInTheDocument();

    expect(requests).toBe(2);
  });
});