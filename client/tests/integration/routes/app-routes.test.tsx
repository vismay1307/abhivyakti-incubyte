import { describe, expect, it } from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";
import { AppProviders } from "../../../src/providers/AppProviders";
import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router-dom";

import { AppRoutes } from "../../../src/routes/AppRoutes";

function renderRoute(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders>
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>
  );
}

describe("Application Routing", () => {
  it("should redirect the home page to events", async () => {
    renderRoute("/");

    expect(
      await screen.findByRole("heading", {
        name: "Events",
      })
    ).toBeInTheDocument();
  });

  it("should render the events page", () => {
    renderRoute("/events");

    expect(
      screen.getByRole("heading", {
        name: "Events",
      })
    ).toBeInTheDocument();
  });

  it("should render the login page", () => {
    renderRoute("/login");

    expect(
      screen.getByRole("heading", {
        name: "Login",
      })
    ).toBeInTheDocument();
  });

  it("should render the registration page", () => {
    renderRoute("/register");

    expect(
      screen.getByRole("heading", {
        name: "Register",
      })
    ).toBeInTheDocument();
  });

  it("should render the booking history page", () => {
    renderRoute("/my-bookings");

    expect(
      screen.getByRole("heading", {
        name: "My Bookings",
      })
    ).toBeInTheDocument();
  });

  it("should render the admin dashboard", () => {
    renderRoute("/admin");

    expect(
      screen.getByRole("heading", {
        name: "Admin Dashboard",
      })
    ).toBeInTheDocument();
  });

  it("should render the admin events page", () => {
    renderRoute("/admin/events");

    expect(
      screen.getByRole("heading", {
        name: "Manage Events",
      })
    ).toBeInTheDocument();
  });

  it("should render the create event page", () => {
    renderRoute("/admin/events/create");

    expect(
      screen.getByRole("heading", {
        name: "Create Event",
      })
    ).toBeInTheDocument();
  });

  it("should render the edit event page", () => {
    renderRoute("/admin/events/event-123/edit");

    expect(
      screen.getByRole("heading", {
        name: "Edit Event",
      })
    ).toBeInTheDocument();
  });

  it("should render a not found page for unknown routes", () => {
    renderRoute("/unknown-page");

    expect(
      screen.getByRole("heading", {
        name: "Page Not Found",
      })
    ).toBeInTheDocument();
  });

  it("should display main navigation links", () => {
    renderRoute("/events");

    expect(
      screen.getByRole("navigation", {
        name: "Main navigation",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "My Bookings",
      })
    ).toHaveAttribute("href", "/my-bookings");
  });

  it("should navigate between events and bookings", async () => {
    const user = userEvent.setup();

    renderRoute("/events");

    await user.click(
      screen.getByRole("link", {
        name: "My Bookings",
      })
    );

    expect(
      await screen.findByRole("heading", {
        name: "My Bookings",
      })
    ).toBeInTheDocument();
  });

  it("should navigate back to events from the not found page", async () => {
    const user = userEvent.setup();

    renderRoute("/unknown-page");

    await user.click(
      screen.getByRole("link", {
        name: "Back to Events",
      })
    );

    expect(
      await screen.findByRole("heading", {
        name: "Events",
      })
    ).toBeInTheDocument();
  });
});