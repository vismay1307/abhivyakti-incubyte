import {
  beforeEach,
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

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";

import { env } from "../../../src/config/env";

import { AppRoutes } from "../../../src/routes/AppRoutes";

import { AppProviders } from "../../../src/providers/AppProviders";

import {
  AuthContext,
  type AuthContextValue,
} from "../../../src/context/AuthContext";

type TestRole =
  | "guest"
  | "customer"
  | "admin";

function renderRoute(
  path: string,
  role: TestRole = "customer"
) {
  const auth: AuthContextValue = {
    user:
      role === "guest"
        ? null
        : {
            id: "test-user",
            role,
          },

    status:
      role === "guest"
        ? "anonymous"
        : "authenticated",

    isAuthenticated: role !== "guest",

    isLoading: false,

    login: vi.fn(),

    completeLogin: vi.fn(),

    logout: vi.fn(),

    retrySession: vi.fn(),
  };

  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders>
        <AuthContext.Provider value={auth}>
          <AppRoutes />
        </AuthContext.Provider>
      </AppProviders>
    </MemoryRouter>
  );
}

describe("Application Routing", () => {
  // Mock the events API because EventsPage
  // fetches upcoming events on mount.
  beforeEach(() => {
    server.use(
      http.get(
        `${env.VITE_API_URL}/events`,
        () =>
          HttpResponse.json({
            success: true,
            data: [],
          })
      )
    );
  });

  // ==========================================
  // Public Landing Page
  // ==========================================

  it("should render the landing page for guests", () => {
    renderRoute("/", "guest");

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /life happens beyond the screen/i,
      })
    ).toBeInTheDocument();
  });

  it("should render the landing page for authenticated customers", () => {
    renderRoute("/", "customer");

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /life happens beyond the screen/i,
      })
    ).toBeInTheDocument();
  });

  it("should render the landing page for authenticated admins", () => {
    renderRoute("/", "admin");

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /life happens beyond the screen/i,
      })
    ).toBeInTheDocument();
  });

  it("should navigate guests to login when Get Started is clicked", async () => {
    const user = userEvent.setup();

    renderRoute("/", "guest");

    await user.click(
      screen.getByRole("link", {
        name: /get started/i,
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Welcome back",
      })
    ).toBeInTheDocument();
  });

  it("should navigate authenticated customers to events when Get Started is clicked", async () => {
    const user = userEvent.setup();

    renderRoute("/", "customer");

    await user.click(
      screen.getByRole("link", {
        name: /get started/i,
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Discover Events",
      })
    ).toBeInTheDocument();
  });

  it("should navigate guests to login when Explore Events is clicked", async () => {
    const user = userEvent.setup();

    renderRoute("/", "guest");

    await user.click(
      screen.getByRole("link", {
        name: /explore events/i,
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Welcome back",
      })
    ).toBeInTheDocument();
  });

  it("should navigate authenticated customers to events when Explore Events is clicked", async () => {
    const user = userEvent.setup();

    renderRoute("/", "customer");

    await user.click(
      screen.getByRole("link", {
        name: /explore events/i,
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Discover Events",
      })
    ).toBeInTheDocument();
  });

  // ==========================================
  // Event Discovery
  // ==========================================

  it("should render the events page", () => {
    renderRoute("/events");

    expect(
      screen.getByRole("heading", {
        name: "Discover Events",
      })
    ).toBeInTheDocument();
  });

  // ==========================================
  // Authentication Routes
  // ==========================================

  it("should render the login page for guests", () => {
    renderRoute("/login", "guest");

    expect(
      screen.getByRole("heading", {
        name: "Welcome back",
      })
    ).toBeInTheDocument();
  });

  it("should render the registration page for guests", () => {
    renderRoute("/register", "guest");

    expect(
      screen.getByRole("heading", {
        name: "Create your account",
      })
    ).toBeInTheDocument();
  });

  it("should render Forgot Password for guests", () => {
    renderRoute("/forgot-password", "guest");

    expect(
      screen.getByRole("heading", {
        name: /forgot your password/i,
      })
    ).toBeInTheDocument();
  });

  it("should navigate from Login to Forgot Password", async () => {
    const user = userEvent.setup();

    renderRoute("/login", "guest");

    await user.click(
      screen.getByRole("link", {
        name: /forgot password/i,
      })
    );

    expect(
      screen.getByRole("heading", {
        name: /forgot your password/i,
      })
    ).toBeInTheDocument();
  });

  // ==========================================
  // Booking Routes
  // ==========================================

  it("should render the my bookings page and fetch booking history", async () => {
    const fetchBookings = vi.fn();

    server.use(
      http.get(
        `${env.VITE_API_URL}/bookings/me`,
        () => {
          fetchBookings();

          return HttpResponse.json({
            success: true,
            data: [],
          });
        }
      )
    );

    renderRoute("/my-bookings");

    expect(
      screen.getByRole("heading", {
        name: "My Bookings",
      })
    ).toBeInTheDocument();

    expect(
      await screen.findByText("No bookings yet")
    ).toBeInTheDocument();

    expect(fetchBookings).toHaveBeenCalledOnce();
  });

  // ==========================================
  // Admin Routes
  // ==========================================

  it("should render the admin dashboard", () => {
    renderRoute("/admin", "admin");

    expect(
      screen.getByRole("heading", {
        name: "Admin Dashboard",
      })
    ).toBeInTheDocument();
  });

  it("should render the manage events page", () => {
    renderRoute("/admin/events", "admin");

    expect(
      screen.getByRole("heading", {
        name: "Manage Events",
      })
    ).toBeInTheDocument();
  });

  it("should render the create event page", () => {
    renderRoute("/admin/events/create", "admin");

    expect(
      screen.getByRole("heading", {
        name: "Create Event",
      })
    ).toBeInTheDocument();
  });

  it("should render the edit event page", () => {
    renderRoute(
      "/admin/events/event-123/edit",
      "admin"
    );

    expect(
      screen.getByRole("heading", {
        name: "Edit Event",
      })
    ).toBeInTheDocument();
  });

  // ==========================================
  // Error Pages
  // ==========================================

  it("should render the not found page", () => {
    renderRoute("/unknown");

    expect(
      screen.getByRole("heading", {
        name: "Page Not Found",
      })
    ).toBeInTheDocument();
  });

  // ==========================================
  // Main Navigation
  // ==========================================

  it("should display the main navigation", () => {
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
    ).toHaveAttribute(
      "href",
      "/my-bookings"
    );
  });

  it("should navigate to my bookings", async () => {
    const user = userEvent.setup();

    renderRoute("/events");

    await user.click(
      screen.getByRole("link", {
        name: "My Bookings",
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "My Bookings",
      })
    ).toBeInTheDocument();
  });

  it("should navigate back to events from the not found page", async () => {
    const user = userEvent.setup();

    renderRoute("/unknown");

    await user.click(
      screen.getByRole("link", {
        name: "Back to Events",
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Discover Events",
      })
    ).toBeInTheDocument();
  });

  // ==========================================
  // Route Guards and Authorization
  // ==========================================

  it("should redirect guests from protected pages to login", () => {
    renderRoute("/events", "guest");

    expect(
      screen.getByRole("heading", {
        name: "Welcome back",
      })
    ).toBeInTheDocument();
  });

  it("should deny customers access to admin pages", () => {
    renderRoute("/admin", "customer");

    expect(
      screen.getByRole("heading", {
        name: "Access Denied",
      })
    ).toBeInTheDocument();
  });

  it("should deny customers access to admin creation routes", () => {
    renderRoute(
      "/admin/events/create",
      "customer"
    );

    expect(
      screen.getByRole("heading", {
        name: "Access Denied",
      })
    ).toBeInTheDocument();
  });

  it("should redirect authenticated customers away from login", () => {
    renderRoute("/login", "customer");

    expect(
      screen.getByRole("heading", {
        name: "Discover Events",
      })
    ).toBeInTheDocument();
  });

  it("should redirect authenticated admins away from login", () => {
    renderRoute("/login", "admin");

    expect(
      screen.getByRole("heading", {
        name: "Admin Dashboard",
      })
    ).toBeInTheDocument();
  });
});