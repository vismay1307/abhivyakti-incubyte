import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { http, HttpResponse, delay } from "msw";

import { server } from "../../mocks/server";
import { eventFixture } from "../../mocks/event.fixture";
import { env } from "../../../src/config/env";
import { CreateEventPage } from "../../../src/pages/admin/CreateEventPage";

const URL = `${env.VITE_API_URL}/events`;

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/admin/events/create"]}>
        <Routes>
          <Route
            path="/admin/events/create"
            element={<CreateEventPage />}
          />
          <Route
            path="/admin/events"
            element={<h1>Manage Events</h1>}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );

  return queryClient;
}

async function fillForm(
  user: ReturnType<typeof userEvent.setup>
) {
  await user.type(
    screen.getByLabelText("Event code"),
    "music001"
  );

  await user.type(
    screen.getByLabelText("Event name"),
    "Music Festival"
  );

  await user.type(
    screen.getByLabelText("Venue"),
    "Ahmedabad"
  );

  await user.type(
    screen.getByLabelText("Category"),
    "Concert"
  );

  await user.type(
    screen.getByLabelText("Event date and time (IST)"),
    "2099-01-15T17:30"
  );

  await user.clear(screen.getByLabelText("Ticket price (₹)"));
  await user.type(screen.getByLabelText("Ticket price (₹)"), "499");

  await user.clear(screen.getByLabelText("Available seats"));
  await user.type(screen.getByLabelText("Available seats"), "100");
}

describe("Create Event Page", () => {
  it("should display the event creation form", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { name: "Create Event" })
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Event code")
    ).toBeInTheDocument();
  });

  it("should create an event and navigate to management", async () => {
    const user = userEvent.setup();
    const requestSpy = vi.fn();

    server.use(
      http.post(URL, async ({ request }) => {
        requestSpy(await request.json());

        return HttpResponse.json({
          success: true,
          data: eventFixture,
        }, { status: 201 });
      })
    );

    renderPage();
    await fillForm(user);

    await user.click(
      screen.getByRole("button", { name: "Create Event" })
    );

    expect(
      await screen.findByRole("heading", {
        name: "Manage Events",
      })
    ).toBeInTheDocument();

    expect(requestSpy).toHaveBeenCalledWith({
      eventCode: "MUSIC001",
      name: "Music Festival",
      venue: "Ahmedabad",
      category: "Concert",
      eventDate: "2099-01-15T12:00:00.000Z",
      ticketPrice: 499,
      availableSeats: 100,
    });
  });

  it("should reject invalid forms without making a request", async () => {
    const user = userEvent.setup();
    const requestSpy = vi.fn();

    server.use(
      http.post(URL, () => {
        requestSpy();
        return HttpResponse.json({});
      })
    );

    renderPage();

    await user.click(
      screen.getByRole("button", { name: "Create Event" })
    );

    expect(
      await screen.findByText("Event code is required")
    ).toBeInTheDocument();

    expect(requestSpy).not.toHaveBeenCalled();
  });

  it("should display duplicate event code errors", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(URL, () =>
        HttpResponse.json({
          success: false,
          error: {
            code: "DUPLICATE_EVENT_CODE",
            message: "Event code already exists",
          },
        }, { status: 409 })
      )
    );

    renderPage();
    await fillForm(user);

    await user.click(
      screen.getByRole("button", { name: "Create Event" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Event code already exists");

    expect(screen.getByLabelText("Event name"))
      .toHaveValue("Music Festival");
  });

  it("should prevent resubmission after an uncertain outcome", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(URL, () => HttpResponse.error())
    );

    renderPage();
    await fillForm(user);

    await user.click(
      screen.getByRole("button", { name: "Create Event" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Creation status could not be confirmed");

    expect(
      screen.getByRole("button", { name: "Create Event" })
    ).toBeDisabled();
  });

  it("should prevent duplicate requests while creating", async () => {
    const user = userEvent.setup();
    const requestSpy = vi.fn();

    server.use(
      http.post(URL, async () => {
        requestSpy();
        await delay(300);

        return HttpResponse.json({
          success: true,
          data: eventFixture,
        }, { status: 201 });
      })
    );

    renderPage();
    await fillForm(user);

    await user.dblClick(
      screen.getByRole("button", { name: "Create Event" })
    );

    await waitFor(() => {
      expect(requestSpy).toHaveBeenCalledTimes(1);
    });

    await screen.findByRole("heading", {
      name: "Manage Events",
    });

    expect(requestSpy).toHaveBeenCalledTimes(1);
  });

  it("should navigate back when cancelled", async () => {
    const user = userEvent.setup();

    renderPage();

    await user.click(
      screen.getByRole("button", { name: "Cancel" })
    );

    expect(
      screen.getByRole("heading", { name: "Manage Events" })
    ).toBeInTheDocument();
  });
});