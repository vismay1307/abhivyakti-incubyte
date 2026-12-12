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
  EventCard,
} from "../../../src/components/events/EventCard.tsx";

import {
  eventFixture,
} from "../../mocks/event.fixture";

describe("EventCard", () => {
  it("should display event information", () => {
    render(
      <EventCard event={eventFixture} />
    );

    expect(
      screen.getByRole("heading", {
        name: "Music Festival",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText("Ahmedabad")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Concert")
    ).toBeInTheDocument();

    expect(
      screen.getByText("MUSIC001")
    ).toBeInTheDocument();
  });

  it("should display ticket price", () => {
    render(
      <EventCard event={eventFixture} />
    );

    expect(
      screen.getByText("₹499")
    ).toBeInTheDocument();
  });

  it("should display the event date", () => {
    render(
      <EventCard event={eventFixture} />
    );

    expect(
      screen.getByText(/15 Jan 2099/)
    ).toBeInTheDocument();
  });

  it("should display available seats", () => {
    render(
      <EventCard event={eventFixture} />
    );

    expect(
      screen.getByText("100 seats available")
    ).toBeInTheDocument();
  });

  it("should display singular seat correctly", () => {
    render(
      <EventCard
        event={{
          ...eventFixture,
          availableSeats: 1,
        }}
      />
    );

    expect(
      screen.getByText("1 seat available")
    ).toBeInTheDocument();
  });

  it("should display Free for zero-price events", () => {
    render(
      <EventCard
        event={{
          ...eventFixture,
          ticketPrice: 0,
        }}
      />
    );

    expect(
      screen.getByText("Free")
    ).toBeInTheDocument();
  });

  it("should disable booking for sold-out events", () => {
    render(
      <EventCard
        event={{
          ...eventFixture,
          availableSeats: 0,
        }}
        onBook={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", {
        name: "Sold Out",
      })
    ).toBeDisabled();
  });

  it("should disable booking for started events", () => {
    render(
      <EventCard
        event={{
          ...eventFixture,
          eventDate: "2000-01-01T10:00:00.000Z",
        }}
        onBook={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", {
        name: "Event Started",
      })
    ).toBeDisabled();
  });

  it("should enable booking for an available event", () => {
    render(
      <EventCard
        event={eventFixture}
        onBook={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", {
        name: "Book Tickets",
      })
    ).toBeEnabled();
  });

  it("should call onBook with the selected event", async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();

    render(
      <EventCard
        event={eventFixture}
        onBook={onBook}
      />
    );

    await user.click(
      screen.getByRole("button", {
        name: "Book Tickets",
      })
    );

    expect(onBook).toHaveBeenCalledOnce();

    expect(onBook).toHaveBeenCalledWith(
      eventFixture
    );
  });

  it("should disable booking until a booking handler is provided", () => {
    render(
      <EventCard event={eventFixture} />
    );

    expect(
      screen.getByRole("button", {
        name: "Book Tickets",
      })
    ).toBeDisabled();
  });
  it("should safely display an invalid event date", () => {
  render(
    <EventCard
      event={{
        ...eventFixture,
        eventDate: "invalid-date",
      }}
      onBook={vi.fn()}
    />
  );

  expect(
    screen.getByText("Date unavailable")
  ).toBeInTheDocument();

  expect(
    screen.getByRole("button", {
      name: "Unavailable",
    })
  ).toBeDisabled();
});

it("should not call booking handler for unavailable events", async () => {
  const user = userEvent.setup();
  const onBook = vi.fn();

  render(
    <EventCard
      event={{
        ...eventFixture,
        availableSeats: 0,
      }}
      onBook={onBook}
    />
  );

  await user.click(
    screen.getByRole("button", {
      name: "Sold Out",
    })
  );

  expect(onBook).not.toHaveBeenCalled();
});
});