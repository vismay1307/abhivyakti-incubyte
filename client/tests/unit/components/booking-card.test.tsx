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

import { BookingCard } from "../../../src/components/bookings/BookingCard.tsx";

import { bookingHistoryFixture } from "../../mocks/booking.fixture";

describe("BookingCard", () => {
  it("should display event information", () => {
    render(
      <BookingCard booking={bookingHistoryFixture} />
    );

    expect(
      screen.getByRole("heading", {
        name: bookingHistoryFixture.event.name,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        bookingHistoryFixture.event.venue
      )
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        bookingHistoryFixture.event.category
      )
    ).toBeInTheDocument();
  });

  it("should display booked tickets and the actual booking price", () => {
    render(
      <BookingCard booking={bookingHistoryFixture} />
    );

    expect(
      screen.getByText("2 tickets")
    ).toBeInTheDocument();

    expect(
      screen.getByText("₹998.00")
    ).toBeInTheDocument();
  });

  it("should display a confirmed status", () => {
    render(
      <BookingCard booking={bookingHistoryFixture} />
    );

    expect(
      screen.getByText("Confirmed")
    ).toBeInTheDocument();
  });

  it("should display a cancelled status", () => {
    render(
      <BookingCard
        booking={{
          ...bookingHistoryFixture,
          status: "cancelled",
          cancelledAt: "2026-12-12T11:00:00.000Z",
        }}
      />
    );

    expect(
      screen.getByText("Cancelled")
    ).toBeInTheDocument();
  });

  it("should allow cancellation for an eligible booking", () => {
    render(
      <BookingCard
        booking={bookingHistoryFixture}
        onCancel={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", {
        name: "Cancel Booking",
      })
    ).toBeEnabled();
  });

  it("should prevent cancellation of an already cancelled booking", () => {
    render(
      <BookingCard
        booking={{
          ...bookingHistoryFixture,
          status: "cancelled",
        }}
        onCancel={vi.fn()}
      />
    );

    expect(
      screen.queryByRole("button", {
        name: "Cancel Booking",
      })
    ).not.toBeInTheDocument();
  });

  it("should disable cancellation for a started event", () => {
    render(
      <BookingCard
        booking={{
          ...bookingHistoryFixture,
          event: {
            ...bookingHistoryFixture.event,
            eventDate: "2000-01-01T10:00:00.000Z",
          },
        }}
        onCancel={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", {
        name: "Event Started",
      })
    ).toBeDisabled();
  });

  it("should disable cancellation without a cancellation handler", () => {
    render(
      <BookingCard booking={bookingHistoryFixture} />
    );

    expect(
      screen.getByRole("button", {
        name: "Cancel Booking",
      })
    ).toBeDisabled();
  });

  it("should notify the parent when cancellation is requested", async () => {
    const user = userEvent.setup();

    const onCancel = vi.fn();

    render(
      <BookingCard
        booking={bookingHistoryFixture}
        onCancel={onCancel}
      />
    );

    await user.click(
      screen.getByRole("button", {
        name: "Cancel Booking",
      })
    );

    expect(onCancel).toHaveBeenCalledWith(
      bookingHistoryFixture
    );
  });

  it("should display a singular ticket label", () => {
    render(
      <BookingCard
        booking={{
          ...bookingHistoryFixture,
          tickets: 1,
        }}
      />
    );

    expect(
      screen.getByText("1 ticket")
    ).toBeInTheDocument();
  });
});