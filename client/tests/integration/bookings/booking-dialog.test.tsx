import {
  describe,
  expect,
  it,
  vi,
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
  BookingDialog,
} from "../../../src/components/bookings/BookingDialog.tsx";

import {
  eventFixture,
} from "../../mocks/event.fixture";

import {
  bookingFixture,
} from "../../mocks/booking.fixture";

const BASE_URL = env.VITE_API_URL;

function renderDialog(event = eventFixture) {
  const onClose = vi.fn();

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

  render(
    <QueryClientProvider client={queryClient}>
      <BookingDialog
        event={event}
        onClose={onClose}
      />
    </QueryClientProvider>
  );

  return { onClose };
}

describe("Booking Dialog", () => {
  it("should display event details and default quantity", () => {
    renderDialog();

    expect(
      screen.getByRole("dialog")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Music Festival")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Ticket quantity")
    ).toHaveValue(1);
  });

  it("should update the estimated total when quantity changes", async () => {
    const user = userEvent.setup();

    renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Increase quantity",
      })
    );

    expect(
      screen.getByLabelText("Ticket quantity")
    ).toHaveValue(2);

    expect(
      screen.getByText("₹998.00")
    ).toBeInTheDocument();
  });

  it("should prevent decreasing quantity below one", () => {
    renderDialog();

    expect(
      screen.getByRole("button", {
        name: "Decrease quantity",
      })
    ).toBeDisabled();
  });

  it("should prevent increasing quantity above available seats", () => {
    renderDialog({
      ...eventFixture,
      availableSeats: 1,
    });

    expect(
      screen.getByRole("button", {
        name: "Increase quantity",
      })
    ).toBeDisabled();
  });

  it("should reject invalid ticket quantities", async () => {
    const user = userEvent.setup();

    renderDialog();

    const input = screen.getByLabelText(
      "Ticket quantity"
    );

    await user.clear(input);
    await user.type(input, "0");

    await user.click(
      screen.getByRole("button", {
        name: "Confirm Booking",
      })
    );

    expect(
      await screen.findByText(
        "Select at least one ticket"
      )
    ).toBeInTheDocument();
  });

  it("should disable booking for sold-out events", () => {
    renderDialog({
      ...eventFixture,
      availableSeats: 0,
    });

    expect(
      screen.getByRole("button", {
        name: "Confirm Booking",
      })
    ).toBeDisabled();
  });

  it("should disable booking for started events", () => {
    renderDialog({
      ...eventFixture,
      eventDate: "2000-01-01T00:00:00.000Z",
    });

    expect(
      screen.getByRole("button", {
        name: "Confirm Booking",
      })
    ).toBeDisabled();
  });

  it("should confirm a booking using the backend response", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(
        `${BASE_URL}/events/${eventFixture.id}/book`,
        async ({ request }) => {
          expect(await request.json()).toEqual({
            tickets: 2,
          });

          return HttpResponse.json(
            {
              success: true,
              data: {
                ...bookingFixture,
                totalPrice: "999.00",
              },
            },
            { status: 201 }
          );
        }
      )
    );

    renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Increase quantity",
      })
    );

    await user.click(
      screen.getByRole("button", {
        name: "Confirm Booking",
      })
    );

    expect(
      await screen.findByRole("heading", {
        name: "Booking Confirmed",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText("₹999.00")
    ).toBeInTheDocument();
  });

  it("should display insufficient seat errors", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(
        `${BASE_URL}/events/${eventFixture.id}/book`,
        () =>
          HttpResponse.json(
            {
              success: false,
              error: {
                code: "INSUFFICIENT_SEATS",
                message: "Insufficient available seats",
              },
            },
            { status: 409 }
          )
      )
    );

    renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Confirm Booking",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Insufficient available seats"
    );
  });

  it("should prevent duplicate booking submissions", async () => {
    const user = userEvent.setup();

    let requests = 0;

    let resolveRequest!: () => void;

    const pendingRequest = new Promise<void>(
      (resolve) => {
        resolveRequest = resolve;
      }
    );

    server.use(
      http.post(
        `${BASE_URL}/events/${eventFixture.id}/book`,
        async () => {
          requests += 1;

          await pendingRequest;

          return HttpResponse.json(
            {
              success: true,
              data: {
                ...bookingFixture,
                tickets: 1,
                totalPrice: "499.00",
              },
            },
            { status: 201 }
          );
        }
      )
    );

    renderDialog();

    try {
      await user.dblClick(
        screen.getByRole("button", {
          name: "Confirm Booking",
        })
      );

      expect(
        await screen.findByRole("button", {
          name: "Booking...",
        })
      ).toBeDisabled();
    } finally {
      resolveRequest();
    }

    await screen.findByRole("heading", {
      name: "Booking Confirmed",
    });

    expect(requests).toBe(1);
  });

  it("should close without booking when cancelled", async () => {
    const user = userEvent.setup();

    const { onClose } = renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Cancel",
      })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });
});