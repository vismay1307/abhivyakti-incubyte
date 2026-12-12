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

import { DeleteEventDialog } from "../../../src/components/admin/DeleteEventDialog";

const URL = `${env.VITE_API_URL}/events/${eventFixture.id}`;

function renderDialog() {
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
      <DeleteEventDialog
        event={eventFixture}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </QueryClientProvider>
  );

  return { onClose, onSuccess };
}

describe("Delete Event Dialog", () => {
  it("should display a confirmation dialog", () => {
    renderDialog();

    expect(screen.getByRole("dialog"))
      .toBeInTheDocument();

    expect(screen.getByText(eventFixture.name))
      .toBeInTheDocument();
  });

  it("should delete only after confirmation", async () => {
    const user = userEvent.setup();
    const requestSpy = vi.fn();

    server.use(
      http.delete(URL, () => {
        requestSpy();

        return HttpResponse.json({
          success: true,
        });
      })
    );

    const { onSuccess } = renderDialog();

    expect(requestSpy).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Delete Event" })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    expect(requestSpy).toHaveBeenCalledTimes(1);
  });

  it("should close without deleting when cancelled", async () => {
    const user = userEvent.setup();

    const { onClose, onSuccess } = renderDialog();

    await user.click(
      screen.getByRole("button", { name: "Cancel" })
    );

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("should display existing booking conflicts", async () => {
    const user = userEvent.setup();

    server.use(
      http.delete(URL, () =>
        HttpResponse.json({
          success: false,
          error: {
            code: "EVENT_HAS_BOOKINGS",
            message: "Event has existing bookings",
          },
        }, { status: 409 })
      )
    );

    const { onSuccess } = renderDialog();

    await user.click(
      screen.getByRole("button", { name: "Delete Event" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Event has existing bookings");

    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("should prevent duplicate deletion requests", async () => {
    const user = userEvent.setup();
    const requestSpy = vi.fn();

    server.use(
      http.delete(URL, async () => {
        requestSpy();
        await delay(300);

        return HttpResponse.json({ success: true });
      })
    );

    const { onSuccess } = renderDialog();

    await user.dblClick(
      screen.getByRole("button", { name: "Delete Event" })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    expect(requestSpy).toHaveBeenCalledTimes(1);
  });

  it("should prevent retrying an uncertain deletion", async () => {
    const user = userEvent.setup();

    server.use(
      http.delete(URL, () => HttpResponse.error())
    );

    renderDialog();

    await user.click(
      screen.getByRole("button", { name: "Delete Event" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Deletion status could not be confirmed");

    expect(
      screen.getByRole("button", { name: "Delete Event" })
    ).toBeDisabled();
  });
});