import { describe, expect, it, vi } from "vitest";

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { http, HttpResponse, delay } from "msw";

import { server } from "../../mocks/server";
import { eventFixture } from "../../mocks/event.fixture";
import { env } from "../../../src/config/env";

import { AddSeatsDialog } from "../../../src/components/admin/AddSeatsDialog";

const URL =
  `${env.VITE_API_URL}/events/${eventFixture.id}/add-seats`;

function renderDialog(event = eventFixture) {
  const onClose = vi.fn();
  const onSuccess = vi.fn();

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <AddSeatsDialog
        event={event}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </QueryClientProvider>
  );

  return { onClose, onSuccess };
}

async function enterSeats(
  user: ReturnType<typeof userEvent.setup>,
  seats: string
) {
  const input = screen.getByLabelText("Additional seats");

  await user.clear(input);
  await user.type(input, seats);
}

describe("Add Seats Dialog", () => {
  it("should display current inventory", () => {
    renderDialog();

    expect(screen.getByText("100 seats"))
      .toBeInTheDocument();
  });

  it("should preview updated inventory", async () => {
    const user = userEvent.setup();

    renderDialog();
    await enterSeats(user, "50");

    expect(screen.getByText("150 seats"))
      .toBeInTheDocument();
  });

  it("should add seats using the correct payload", async () => {
    const user = userEvent.setup();
    const requestSpy = vi.fn();

    const updatedEvent = {
      ...eventFixture,
      availableSeats: 150,
    };

    server.use(
      http.post(URL, async ({ request }) => {
        requestSpy(await request.json());

        return HttpResponse.json({
          success: true,
          data: updatedEvent,
        });
      })
    );

    const { onSuccess } = renderDialog();

    await enterSeats(user, "50");

    await user.click(
      screen.getByRole("button", { name: "Add Seats" })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(updatedEvent);
    });

    expect(requestSpy).toHaveBeenCalledWith({
      seats: 50,
    });
  });

  it.each(["0", "-1", "1.5"])(
    "should reject invalid seat quantity %s",
    async (quantity) => {
      const user = userEvent.setup();
      const requestSpy = vi.fn();

      server.use(
        http.post(URL, () => {
          requestSpy();
          return HttpResponse.json({});
        })
      );

      renderDialog();

      await enterSeats(user, quantity);

      await user.click(
        screen.getByRole("button", { name: "Add Seats" })
      );

      expect(
        await screen.findByText(
          quantity === "1.5"
            ? "Seats must be a whole number"
            : "Add at least one seat"
        )
      ).toBeInTheDocument();

      expect(requestSpy).not.toHaveBeenCalled();
    }
  );

  it("should reject available inventory overflow", async () => {
    const user = userEvent.setup();

    renderDialog({
      ...eventFixture,
      availableSeats: 2147483646,
    });

    await enterSeats(user, "2");

    await user.click(
      screen.getByRole("button", { name: "Add Seats" })
    );

    expect(
      await screen.findByText(
        "Adding these seats would exceed the inventory limit."
      )
    ).toBeInTheDocument();
  });

  it("should allow seats to be added to a sold out event", async () => {
    const user = userEvent.setup();

    renderDialog({
      ...eventFixture,
      availableSeats: 0,
    });

    await enterSeats(user, "10");

    expect(screen.getByText("10 seats"))
      .toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Add Seats" })
    ).toBeEnabled();
  });

  it("should display backend inventory conflicts", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(URL, () =>
        HttpResponse.json({
          success: false,
          error: {
            message: "Inventory limit exceeded",
          },
        }, { status: 409 })
      )
    );

    renderDialog();

    await enterSeats(user, "50");

    await user.click(
      screen.getByRole("button", { name: "Add Seats" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Inventory limit exceeded");
  });

  it("should prevent retrying an uncertain seat addition", async () => {
    const user = userEvent.setup();

    server.use(
      http.post(URL, () => HttpResponse.error())
    );

    renderDialog();

    await enterSeats(user, "50");

    await user.click(
      screen.getByRole("button", { name: "Add Seats" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Seat addition status could not be confirmed");

    expect(
      screen.getByRole("button", { name: "Add Seats" })
    ).toBeDisabled();
  });

  it("should prevent duplicate seat additions", async () => {
    const user = userEvent.setup();
    const requestSpy = vi.fn();

    server.use(
      http.post(URL, async () => {
        requestSpy();
        await delay(300);

        return HttpResponse.json({
          success: true,
          data: {
            ...eventFixture,
            availableSeats: 150,
          },
        });
      })
    );

    const { onSuccess } = renderDialog();

    await enterSeats(user, "50");

    await user.dblClick(
      screen.getByRole("button", { name: "Add Seats" })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    expect(requestSpy).toHaveBeenCalledTimes(1);
  });

  it("should close without submitting when cancelled", async () => {
    const user = userEvent.setup();

    const { onClose, onSuccess } = renderDialog();

    await user.click(
      screen.getByRole("button", { name: "Cancel" })
    );

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
  });
});