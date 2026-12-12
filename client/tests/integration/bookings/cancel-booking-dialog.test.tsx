import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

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

import { CancelBookingDialog } from "../../../src/components/bookings/CancelBookingDialog";

import {
  bookingHistoryFixture,
  cancelledBookingFixture,
} from "../../mocks/booking.fixture";

import type { BookingHistory } from "../../../src/types/booking.types";

const CANCEL_URL =
  `${env.VITE_API_URL}/bookings/` +
  `${bookingHistoryFixture.id}/cancel`;

function renderDialog(
  booking: BookingHistory =
    bookingHistoryFixture
) {
  const onClose = vi.fn();

  const onCancelled = vi.fn();

  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: {
        retry: false,
      },
      queries: {
        retry: false,
      },
    },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <CancelBookingDialog
        booking={booking}
        onClose={onClose}
        onCancelled={onCancelled}
      />
    </QueryClientProvider>
  );

  return {
    onClose,
    onCancelled,
  };
}

describe("Cancel Booking Dialog", () => {
  it("should display booking information", () => {
    renderDialog();

    expect(
      screen.getByRole("dialog")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Cancel Booking?",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        bookingHistoryFixture.event.name
      )
    ).toBeInTheDocument();

    expect(
      screen.getByText("₹998.00")
    ).toBeInTheDocument();
  });

  it("should close without cancelling when the user keeps the booking", async () => {
    const user = userEvent.setup();

    const requestSpy = vi.fn();

    server.use(
      http.post(CANCEL_URL, () => {
        requestSpy();

        return HttpResponse.json({
          success: true,
          data: cancelledBookingFixture,
        });
      })
    );

    const { onClose } = renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Keep Booking",
      })
    );

    expect(onClose).toHaveBeenCalledTimes(1);

    expect(requestSpy).not.toHaveBeenCalled();
  });

  it("should cancel a booking after confirmation", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(CANCEL_URL, () =>
        HttpResponse.json({
          success: true,
          message: "Booking cancelled successfully",
          data: cancelledBookingFixture,
        })
      )
    );

    const { onCancelled } = renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Confirm Cancellation",
      })
    );

    await waitFor(() => {
      expect(onCancelled).toHaveBeenCalledWith(
        cancelledBookingFixture
      );
    });
  });

  it("should prevent cancellation of an already cancelled booking", () => {
    renderDialog({
      ...bookingHistoryFixture,
      status: "cancelled",
    });

    expect(
      screen.getByRole("button", {
        name: "Confirm Cancellation",
      })
    ).toBeDisabled();
  });

  it("should prevent cancellation of a started event", () => {
    renderDialog({
      ...bookingHistoryFixture,
      event: {
        ...bookingHistoryFixture.event,
        eventDate: "2000-01-01T10:00:00.000Z",
      },
    });

    expect(
      screen.getByRole("button", {
        name: "Confirm Cancellation",
      })
    ).toBeDisabled();
  });

  it.each([
    [403, "You cannot cancel this booking"],
    [409, "Booking already cancelled"],
    [400, "Event has already started"],
  ])(
    "should display the API error for status %s",
    async (status, message) => {
      const user = userEvent.setup();

      server.use(
        http.post(CANCEL_URL, () =>
          HttpResponse.json(
            {
              success: false,
              error: {
                code: "CANCELLATION_FAILED",
                message,
              },
            },
            { status }
          )
        )
      );

      renderDialog();

      await user.click(
        screen.getByRole("button", {
          name: "Confirm Cancellation",
        })
      );

      expect(
        await screen.findByRole("alert")
      ).toHaveTextContent(message);
    }
  );

  it("should prevent duplicate cancellation requests", async () => {
    const user = userEvent.setup();

    let requestCount = 0;

    server.use(
      http.post(CANCEL_URL, async () => {
        requestCount += 1;

        await delay(300);

        return HttpResponse.json({
          success: true,
          data: cancelledBookingFixture,
        });
      })
    );

    const { onCancelled } = renderDialog();

    await user.dblClick(
      screen.getByRole("button", {
        name: "Confirm Cancellation",
      })
    );

    expect(
      screen.getByRole("button", {
        name: "Cancelling...",
      })
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Keep Booking",
      })
    ).toBeDisabled();

    await waitFor(() => {
      expect(onCancelled).toHaveBeenCalledTimes(1);
    });

    expect(requestCount).toBe(1);
  });

  it("should handle an uncertain network outcome safely", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(CANCEL_URL, () =>
        HttpResponse.error()
      )
    );

    renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Confirm Cancellation",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Cancellation status could not be confirmed"
    );

    expect(
      screen.getByRole("button", {
        name: "Confirm Cancellation",
      })
    ).toBeDisabled();
  });
});