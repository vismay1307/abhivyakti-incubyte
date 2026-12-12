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

import { MemoryRouter } from "react-router-dom";

import { AdminEventCard } from "../../../src/components/admin/AdminEventCard";

import { eventFixture } from "../../mocks/event.fixture";

function renderCard(
  overrides: Partial<
    React.ComponentProps<typeof AdminEventCard>
  > = {}
) {
  render(
    <MemoryRouter>
      <AdminEventCard
        event={eventFixture}
        {...overrides}
      />
    </MemoryRouter>
  );
}

describe("AdminEventCard", () => {
  it("should display event details", () => {
    renderCard();

    expect(
      screen.getByRole("heading", {
        name: eventFixture.name,
      })
    ).toBeInTheDocument();

    expect(screen.getByText(eventFixture.eventCode))
      .toBeInTheDocument();

    expect(screen.getByText(eventFixture.venue))
      .toBeInTheDocument();

    expect(screen.getByText(eventFixture.category))
      .toBeInTheDocument();
  });

  it("should display ticket price and available seats", () => {
    renderCard();

    expect(screen.getByText("₹499"))
      .toBeInTheDocument();

    expect(screen.getByText("100 seats available"))
      .toBeInTheDocument();
  });

  it("should link to the correct edit route", () => {
    renderCard();

    expect(
      screen.getByRole("link", {
        name: "Edit",
      })
    ).toHaveAttribute(
      "href",
      `/admin/events/${eventFixture.id}/edit`
    );
  });

  it("should display sold out events", () => {
    renderCard({
      event: {
        ...eventFixture,
        availableSeats: 0,
      },
    });

    expect(screen.getByText("Sold Out"))
      .toBeInTheDocument();
  });

  it("should display free events", () => {
    renderCard({
      event: {
        ...eventFixture,
        ticketPrice: 0,
      },
    });

    expect(screen.getByText("Free"))
      .toBeInTheDocument();
  });

  it("should notify the parent when adding seats", async () => {
    const user = userEvent.setup();

    const onAddSeats = vi.fn();

    renderCard({ onAddSeats });

    await user.click(
      screen.getByRole("button", {
        name: "Add Seats",
      })
    );

    expect(onAddSeats).toHaveBeenCalledWith(
      eventFixture
    );
  });

  it("should notify the parent when deleting an event", async () => {
    const user = userEvent.setup();

    const onDelete = vi.fn();

    renderCard({ onDelete });

    await user.click(
      screen.getByRole("button", {
        name: "Delete",
      })
    );

    expect(onDelete).toHaveBeenCalledWith(
      eventFixture
    );
  });

  it("should disable actions without handlers", () => {
    renderCard();

    expect(
      screen.getByRole("button", {
        name: "Add Seats",
      })
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Delete",
      })
    ).toBeDisabled();
  });

  it("should allow inventory replenishment for sold out events", () => {
    renderCard({
      event: {
        ...eventFixture,
        availableSeats: 0,
      },
      onAddSeats: vi.fn(),
    });

    expect(
      screen.getByRole("button", {
        name: "Add Seats",
      })
    ).toBeEnabled();
  });

  it("should display started events", () => {
    renderCard({
      event: {
        ...eventFixture,
        eventDate: "2000-01-01T10:00:00.000Z",
      },
    });

    expect(screen.getByText("Event Started"))
      .toBeInTheDocument();
  });
});