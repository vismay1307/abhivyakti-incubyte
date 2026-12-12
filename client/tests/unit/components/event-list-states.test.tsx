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
  EventsLoading,
  EventsError,
  EventsEmpty,
} from "../../../src/components/events/EventListStates";

describe("Event List States", () => {
  it("should display accessible loading feedback", () => {
    render(<EventsLoading />);

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Loading events...");
  });

  it("should display six loading skeletons", () => {
    render(<EventsLoading />);

    expect(
      screen.getAllByTestId("event-skeleton")
    ).toHaveLength(6);
  });

  it("should display an API error", () => {
    render(
      <EventsError
        message="Server unavailable"
        onRetry={vi.fn()}
      />
    );

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent("Unable to load events");

    expect(
      screen.getByText("Server unavailable")
    ).toBeInTheDocument();
  });

  it("should call the retry handler", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <EventsError
        message="Server unavailable"
        onRetry={onRetry}
      />
    );

    await user.click(
      screen.getByRole("button", {
        name: "Retry",
      })
    );

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("should disable retry while fetching", () => {
    render(
      <EventsError
        message="Server unavailable"
        onRetry={vi.fn()}
        isFetching
      />
    );

    expect(
      screen.getByRole("button", {
        name: "Retry",
      })
    ).toBeDisabled();
  });

  it("should display the upcoming events empty state", () => {
    render(<EventsEmpty hasFilters={false} />);

    expect(
      screen.getByText("No upcoming events")
    ).toBeInTheDocument();
  });

  it("should display the search empty state", () => {
    render(<EventsEmpty hasFilters />);

    expect(
      screen.getByText("No matching events")
    ).toBeInTheDocument();
  });
});