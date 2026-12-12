import {
  describe,
  expect,
  it,
  vi,
  beforeEach,
} from "vitest";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Routes,
  Route,
} from "react-router-dom";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";
import { eventFixture } from "../../mocks/event.fixture";
import { env } from "../../../src/config/env";
import { EditEventPage } from "../../../src/pages/admin/EditEventPage";

const URL = `${env.VITE_API_URL}/events`;

function renderPage(id = eventFixture.id) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter
        initialEntries={[`/admin/events/${id}/edit`]}
      >
        <Routes>
          <Route
            path="/admin/events/:id/edit"
            element={<EditEventPage />}
          />

          <Route
            path="/admin/events"
            element={<h1>Manage Events</h1>}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Edit Event Page", () => {
  beforeEach(() => {
    server.use(
      http.get(URL, () =>
        HttpResponse.json({
          success: true,
          data: [eventFixture],
        })
      )
    );
  });

  it("should load and prefill existing event details", async () => {
    renderPage();

    expect(
      await screen.findByLabelText("Event name")
    ).toHaveValue(eventFixture.name);

    expect(screen.getByLabelText("Available seats"))
      .toHaveValue(100);
  });

  it("should send only modified fields", async () => {
    const user = userEvent.setup();
    const requestSpy = vi.fn();

    server.use(
      http.put(
        `${URL}/${eventFixture.id}`,
        async ({ request }) => {
          requestSpy(await request.json());

          return HttpResponse.json({
            success: true,
            data: {
              ...eventFixture,
              name: "Updated Festival",
            },
          });
        }
      )
    );

    renderPage();

    const input = await screen.findByLabelText("Event name");

    await user.clear(input);
    await user.type(input, "Updated Festival");

    await user.click(
      screen.getByRole("button", { name: "Save Changes" })
    );

    await screen.findByRole("heading", {
      name: "Manage Events",
    });

    expect(requestSpy).toHaveBeenCalledWith({
      name: "Updated Festival",
    });
  });

  it("should not send an empty update", async () => {
    const user = userEvent.setup();
    const requestSpy = vi.fn();

    server.use(
      http.put(`${URL}/${eventFixture.id}`, () => {
        requestSpy();
        return HttpResponse.json({});
      })
    );

    renderPage();

    await screen.findByLabelText("Event name");

    await user.click(
      screen.getByRole("button", { name: "Save Changes" })
    );

    expect(
      await screen.findByText("No changes to save.")
    ).toBeInTheDocument();

    expect(requestSpy).not.toHaveBeenCalled();
  });

  it("should display event not found for an unknown ID", async () => {
    renderPage("unknown-event");

    expect(
      await screen.findByRole("heading", {
        name: "Event not found",
      })
    ).toBeInTheDocument();
  });

  it("should display loading failures", async () => {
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

  it("should display update conflicts and preserve form values", async () => {
    const user = userEvent.setup();

    server.use(
      http.put(`${URL}/${eventFixture.id}`, () =>
        HttpResponse.json({
          success: false,
          error: {
            message: "Event code already exists",
          },
        }, { status: 409 })
      )
    );

    renderPage();

    const input = await screen.findByLabelText("Event code");

    await user.clear(input);
    await user.type(input, "DUPLICATE");

    await user.click(
      screen.getByRole("button", { name: "Save Changes" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Event code already exists");

    expect(input).toHaveValue("DUPLICATE");
  });

  it("should prevent resubmission after an uncertain update", async () => {
    const user = userEvent.setup();

    server.use(
      http.put(
        `${URL}/${eventFixture.id}`,
        () => HttpResponse.error()
      )
    );

    renderPage();

    const input = await screen.findByLabelText("Event name");

    await user.type(input, " Updated");

    await user.click(
      screen.getByRole("button", { name: "Save Changes" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Update status could not be confirmed");

    expect(
      screen.getByRole("button", { name: "Save Changes" })
    ).toBeDisabled();
  });

  it("should navigate back when cancelled", async () => {
    const user = userEvent.setup();

    renderPage();

    await screen.findByLabelText("Event name");

    await user.click(
      screen.getByRole("button", { name: "Cancel" })
    );

    expect(
      screen.getByRole("heading", { name: "Manage Events" })
    ).toBeInTheDocument();
  });
});