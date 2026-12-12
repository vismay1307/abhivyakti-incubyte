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

import { EventForm } from "../../../src/components/admin/EventForm";

import { toEventFormValues } from "../../../src/schemas/admin-event.schema";

import { eventFixture } from "../../mocks/event.fixture";

const initialValues = toEventFormValues(eventFixture);

function renderForm(
  overrides: Partial<
    React.ComponentProps<typeof EventForm>
  > = {}
) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);

  const onCancel = vi.fn();

  render(
    <EventForm
      onSubmit={onSubmit}
      onCancel={onCancel}
      {...overrides}
    />
  );

  return {
    onSubmit,
    onCancel,
  };
}

describe("EventForm", () => {
  it("should display all event form fields", () => {
    renderForm();

    expect(screen.getByLabelText("Event code"))
      .toBeInTheDocument();

    expect(screen.getByLabelText("Event name"))
      .toBeInTheDocument();

    expect(screen.getByLabelText("Venue"))
      .toBeInTheDocument();

    expect(screen.getByLabelText("Category"))
      .toBeInTheDocument();

    expect(
      screen.getByLabelText("Event date and time (IST)")
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Ticket price (₹)"))
      .toBeInTheDocument();

    expect(screen.getByLabelText("Available seats"))
      .toBeInTheDocument();
  });

  it("should display the default create button", () => {
    renderForm();

    expect(
      screen.getByRole("button", {
        name: "Create Event",
      })
    ).toBeInTheDocument();
  });

  it("should reject an empty form", async () => {
    const user = userEvent.setup();

    const { onSubmit } = renderForm();

    await user.click(
      screen.getByRole("button", {
        name: "Create Event",
      })
    );

    expect(
      await screen.findByText("Event code is required")
    ).toBeInTheDocument();

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("should prefill event details for editing", () => {
    renderForm({
      initialValues,
      submitLabel: "Save Changes",
    });

    expect(screen.getByLabelText("Event code"))
      .toHaveValue(eventFixture.eventCode);

    expect(screen.getByLabelText("Event name"))
      .toHaveValue(eventFixture.name);

    expect(screen.getByLabelText("Ticket price (₹)"))
      .toHaveValue(eventFixture.ticketPrice);

    expect(
      screen.getByRole("button", {
        name: "Save Changes",
      })
    ).toBeInTheDocument();
  });

  it("should submit normalized event data", async () => {
    const user = userEvent.setup();

    const { onSubmit } = renderForm({
      initialValues: {
        ...initialValues,
        eventCode: " music001 ",
        name: " Music Festival ",
      },
    });

    await user.click(
      screen.getByRole("button", {
        name: "Create Event",
      })
    );

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        ...initialValues,
        eventCode: "MUSIC001",
        name: "Music Festival",
      });
    });
  });

  it("should reject negative ticket prices", async () => {
    const user = userEvent.setup();

    const { onSubmit } = renderForm({
      initialValues: {
        ...initialValues,
        ticketPrice: -10,
      },
    });

    await user.click(
      screen.getByRole("button", {
        name: "Create Event",
      })
    );

    expect(
      await screen.findByText(
        "Ticket price cannot be negative"
      )
    ).toBeInTheDocument();

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("should reject fractional seat counts", async () => {
    const user = userEvent.setup();

    const { onSubmit } = renderForm({
      initialValues: {
        ...initialValues,
        availableSeats: 1.5,
      },
    });

    await user.click(
      screen.getByRole("button", {
        name: "Create Event",
      })
    );

    expect(
      await screen.findByText(
        "Available seats must be a whole number"
      )
    ).toBeInTheDocument();

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("should display server errors", () => {
    renderForm({
      errorMessage: "Event code already exists",
    });

    expect(screen.getByRole("alert"))
      .toHaveTextContent("Event code already exists");
  });

  it("should disable inputs and actions while pending", () => {
    renderForm({
      isPending: true,
      pendingLabel: "Creating Event...",
    });

    expect(screen.getByLabelText("Event name"))
      .toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Creating Event...",
      })
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Cancel",
      })
    ).toBeDisabled();
  });

  it("should notify the parent when cancelled", async () => {
    const user = userEvent.setup();

    const { onCancel, onSubmit } = renderForm();

    await user.click(
      screen.getByRole("button", {
        name: "Cancel",
      })
    );

    expect(onCancel).toHaveBeenCalledTimes(1);

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("should prevent duplicate form submissions", async () => {
    const user = userEvent.setup();

    let resolveSubmit!: () => void;

    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSubmit = resolve;
        })
    );

    renderForm({
      initialValues,
      onSubmit,
    });

    await user.dblClick(
      screen.getByRole("button", {
        name: "Create Event",
      })
    );

    expect(onSubmit).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole("button", {
        name: "Saving...",
      })
    ).toBeDisabled();

    resolveSubmit();

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Create Event",
        })
      ).toBeEnabled();
    });
  });

  it("should preserve entered values after submission failure", async () => {
    const user = userEvent.setup();

    const onSubmit = vi.fn().mockRejectedValue(
      new Error("Request failed")
    );

    renderForm({
      initialValues,
      onSubmit,
    });

    await user.click(
      screen.getByRole("button", {
        name: "Create Event",
      })
    );

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);

      expect(
        screen.getByRole("button", {
          name: "Create Event",
        })
      ).toBeEnabled();
    });

    expect(screen.getByLabelText("Event name"))
      .toHaveValue(initialValues.name);
  });
});