import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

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

import {
  http,
  HttpResponse,
  delay,
} from "msw";

import { server } from "../../mocks/server";

import { env } from "../../../src/config/env";

import { MyBookingsPage } from "../../../src/pages/bookings/MyBookingsPage";

import { bookingHistoryFixture } from "../../mocks/booking.fixture";

vi.mock("../../../src/hooks/useAuth", () => ({
  useAuth: () => ({
    user: {
      id: "user-123",
      role: "customer",
    },
    isAuthenticated: true,
    status: "authenticated",
  }),
}));

const BASE_URL = env.VITE_API_URL;

const cancelledBooking = {
  ...bookingHistoryFixture,
  id: "44444444-4444-4444-8444-444444444444",
  status: "cancelled" as const,
  cancelledAt: "2026-12-12T11:00:00.000Z",
  event: {
    ...bookingHistoryFixture.event,
    name: "Dance Festival",
  },
};

function mockBookings(
  bookings = [
    bookingHistoryFixture,
    cancelledBooking,
  ]
) {
  server.use(
    http.get(`${BASE_URL}/bookings/me`, () =>
      HttpResponse.json({
        success: true,
        data: bookings,
      })
    )
  );
}

function renderPage() {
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

  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <MyBookingsPage />
      </QueryClientProvider>
    </MemoryRouter>
  );
}

describe("My Bookings Dashboard", () => {
  it("should display the page heading", async () => {
    mockBookings();

    renderPage();

    expect(
      screen.getByRole("heading", {
        name: "My Bookings",
      })
    ).toBeInTheDocument();

    await screen.findByText("Music Festival");
  });

  it("should display confirmed and cancelled bookings", async () => {
    mockBookings();

    renderPage();

    const cards =
      await screen.findAllByRole("article");

    expect(cards).toHaveLength(2);

    expect(
      within(cards[0]).getByText("Confirmed")
    ).toBeInTheDocument();

    expect(
      within(cards[1]).getByText("Cancelled")
    ).toBeInTheDocument();
  });

  it("should display booking summary counts", async () => {
    mockBookings();

    renderPage();

    const summary = await screen.findByRole(
      "region",
      { name: "Booking summary" }
    );

    expect(
      within(summary).getByText("Total bookings")
    ).toBeInTheDocument();

    expect(
      within(summary).getByText("2")
    ).toBeInTheDocument();

    expect(
      within(summary).getAllByText("1")
    ).toHaveLength(2);
  });

  it("should display a loading state", async () => {
    server.use(
      http.get(
        `${BASE_URL}/bookings/me`,
        async () => {
          await delay(200);

          return HttpResponse.json({
            success: true,
            data: [],
          });
        }
      )
    );

    renderPage();

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Loading bookings");

    await screen.findByRole("heading", {
      name: "No bookings yet",
    });
  });

  it("should display an empty state", async () => {
    mockBookings([]);

    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "No bookings yet",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "Explore Events",
      })
    ).toHaveAttribute("href", "/events");
  });

  it("should display an error when the request fails", async () => {
    server.use(
      http.get(`${BASE_URL}/bookings/me`, () =>
        HttpResponse.json(
          { success: false },
          { status: 500 }
        )
      )
    );

    renderPage();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to load bookings"
    );
  });

  it("should retry a failed request", async () => {
    const user = userEvent.setup();

    let requestCount = 0;

    server.use(
      http.get(`${BASE_URL}/bookings/me`, () => {
        requestCount += 1;

        if (requestCount === 1) {
          return HttpResponse.json(
            { success: false },
            { status: 500 }
          );
        }

        return HttpResponse.json({
          success: true,
          data: [bookingHistoryFixture],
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
      await screen.findByRole("heading", {
        name: bookingHistoryFixture.event.name,
      })
    ).toBeInTheDocument();

    expect(requestCount).toBe(2);
  });

  it("should refresh booking history", async () => {
    const user = userEvent.setup();

    mockBookings([bookingHistoryFixture]);

    renderPage();

    await screen.findByRole("article");

    mockBookings();

    await user.click(
      screen.getByRole("button", {
        name: "Refresh bookings",
      })
    );

    expect(
      await screen.findByText("Dance Festival")
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(2);
  });

  it("should preserve bookings when background refresh fails", async () => {
    const user = userEvent.setup();

    mockBookings([bookingHistoryFixture]);

    renderPage();

    await screen.findByRole("article");

    server.use(
      http.get(`${BASE_URL}/bookings/me`, () =>
        HttpResponse.json(
          { success: false },
          { status: 500 }
        )
      )
    );

    await user.click(
      screen.getByRole("button", {
        name: "Refresh bookings",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to refresh bookings"
    );

    expect(
      screen.getByRole("article")
    ).toBeInTheDocument();
  });
  it("should open a cancellation confirmation dialog", async () => {
  const user = userEvent.setup();

  mockBookings([bookingHistoryFixture]);

  renderPage();

  await user.click(
    await screen.findByRole("button", {
      name: "Cancel Booking",
    })
  );

  expect(
    screen.getByRole("dialog")
  ).toBeInTheDocument();

  expect(
    screen.getByRole("heading", {
      name: "Cancel Booking?",
    })
  ).toBeInTheDocument();
});

it("should close the cancellation dialog without cancelling", async () => {
  const user = userEvent.setup();

  mockBookings([bookingHistoryFixture]);

  renderPage();

  await user.click(
    await screen.findByRole("button", {
      name: "Cancel Booking",
    })
  );

  await user.click(
    screen.getByRole("button", {
      name: "Keep Booking",
    })
  );

  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();

  expect(
    screen.getByRole("button", {
      name: "Cancel Booking",
    })
  ).toBeEnabled();
});

it("should update booking history after successful cancellation", async () => {
  const user = userEvent.setup();

  let isCancelled = false;

  const updatedBooking = {
    ...bookingHistoryFixture,
    status: "cancelled" as const,
    cancelledAt: "2026-12-12T11:00:00.000Z",
  };

  server.use(
    http.get(`${BASE_URL}/bookings/me`, () =>
      HttpResponse.json({
        success: true,
        data: [
          isCancelled
            ? updatedBooking
            : bookingHistoryFixture,
        ],
      })
    ),

    http.post(
      `${BASE_URL}/bookings/${bookingHistoryFixture.id}/cancel`,
      () => {
        isCancelled = true;

        return HttpResponse.json({
          success: true,
          message: "Booking cancelled successfully",
          data: updatedBooking,
        });
      }
    )
  );

  renderPage();

  await user.click(
    await screen.findByRole("button", {
      name: "Cancel Booking",
    })
  );

  await user.click(
    screen.getByRole("button", {
      name: "Confirm Cancellation",
    })
  );

  expect(
    await screen.findByText(
      "Booking cancelled successfully."
    )
  ).toBeInTheDocument();

  const card = screen.getByRole("article");

  expect(
    within(card).getByText("Cancelled")
  ).toBeInTheDocument();

  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();

  expect(
    within(card).queryByRole("button", {
      name: "Cancel Booking",
    })
  ).not.toBeInTheDocument();
});

it("should preserve the booking when cancellation fails", async () => {
  const user = userEvent.setup();

  mockBookings([bookingHistoryFixture]);

  server.use(
    http.post(
      `${BASE_URL}/bookings/${bookingHistoryFixture.id}/cancel`,
      () =>
        HttpResponse.json(
          {
            success: false,
            error: {
              code: "FORBIDDEN",
              message: "Cancellation is not permitted",
            },
          },
          { status: 403 }
        )
    )
  );

  renderPage();

  await user.click(
    await screen.findByRole("button", {
      name: "Cancel Booking",
    })
  );

  await user.click(
    screen.getByRole("button", {
      name: "Confirm Cancellation",
    })
  );

  expect(
    await screen.findByRole("alert")
  ).toHaveTextContent(
    "Cancellation is not permitted"
  );

  expect(
    within(screen.getByRole("article", {
      hidden: true,
    })).getByText("Confirmed")
  ).toBeInTheDocument();
});
});