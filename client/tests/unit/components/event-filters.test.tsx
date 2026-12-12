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
  EventFilters,
} from "../../../src/components/events/EventFilters";

describe("EventFilters", () => {
  it("should render all supported filters", () => {
    render(
      <EventFilters onApply={vi.fn()} />
    );

    expect(
      screen.getByLabelText("Event name")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Venue")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Category")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Start date")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("End date")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Minimum price (₹)")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Maximum price (₹)")
    ).toBeInTheDocument();
  });

  it("should not apply filters while typing", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();

    render(
      <EventFilters onApply={onApply} />
    );

    await user.type(
      screen.getByLabelText("Event name"),
      "Music"
    );

    expect(onApply).not.toHaveBeenCalled();
  });

  it("should apply normalized filters", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();

    render(
      <EventFilters onApply={onApply} />
    );

    await user.type(
      screen.getByLabelText("Event name"),
      "  Music  "
    );

    await user.type(
      screen.getByLabelText("Minimum price (₹)"),
      "0"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    await waitFor(() => {
      expect(onApply).toHaveBeenCalledWith({
        name: "Music",
        minPrice: 0,
      });
    });
  });

  it("should prevent submission of invalid price ranges", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();

    render(
      <EventFilters onApply={onApply} />
    );

    await user.type(
      screen.getByLabelText("Minimum price (₹)"),
      "1000"
    );

    await user.type(
      screen.getByLabelText("Maximum price (₹)"),
      "100"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    expect(
      await screen.findByText(
        "Maximum price must be greater than or equal to minimum price"
      )
    ).toBeInTheDocument();

    expect(onApply).not.toHaveBeenCalled();
  });

  it("should clear inputs and applied filters", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();

    render(
      <EventFilters onApply={onApply} />
    );

    await user.type(
      screen.getByLabelText("Event name"),
      "Music"
    );

    await user.type(
      screen.getByLabelText("Venue"),
      "Ahmedabad"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Clear Filters",
      })
    );

    expect(
      screen.getByLabelText("Event name")
    ).toHaveValue("");

    expect(
      screen.getByLabelText("Venue")
    ).toHaveValue("");

    expect(onApply).toHaveBeenCalledWith({});
  });

  it("should apply an empty filter object when no filters are entered", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();

    render(
      <EventFilters onApply={onApply} />
    );

    await user.click(
      screen.getByRole("button", {
        name: "Apply Filters",
      })
    );

    await waitFor(() => {
      expect(onApply).toHaveBeenCalledWith({});
    });
  });
});