import { describe, expect, it, vi } from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Routes,
  Route,
} from "react-router-dom";

import {
  AuthContext,
  type AuthContextValue,
} from "../../../src/context/AuthContext";

import { AuthNavigation } from "../../../src/components/auth/AuthNavigation";

import { MainLayout } from "../../../src/layouts/MainLayout";

import { AdminLayout } from "../../../src/layouts/AdminLayout";

import { AppProviders } from "../../../src/providers/AppProviders";

const customer = {
  id: "customer-123",
  name: "Test User",
  email: "test@example.com",
  role: "customer" as const,
};

const defaultAuth: AuthContextValue = {
  user: customer,
  status: "authenticated",
  isAuthenticated: true,
  isLoading: false,
  login: vi.fn(),
  completeLogin: vi.fn(),
  logout: vi.fn(),
  retrySession: vi.fn(),
};

function renderNavigation(
  auth: Partial<AuthContextValue> = {}
) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider
        value={{
          ...defaultAuth,
          ...auth,
        }}
      >
        <AuthNavigation />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe("Authentication Navigation", () => {
  it("should display the authenticated user's name", () => {
    renderNavigation();

    expect(
      screen.getByText("Test User")
    ).toBeInTheDocument();
  });

it("should display the customer role", () => {
  renderNavigation();

  expect(
    screen.getByText("Customer", {
      exact: true,
    })
  ).toBeInTheDocument();

  expect(
    screen.queryByText("Customer account")
  ).not.toBeInTheDocument();
});
  it("should display a fallback name after session restoration", () => {
    renderNavigation({
      user: {
        id: "customer-123",
        role: "customer",
      },
    });

    expect(
      screen.getByText("Customer", {
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it("should not display admin navigation to customers", () => {
    renderNavigation();

    expect(
      screen.queryByRole("link", {
        name: "Admin Dashboard",
      })
    ).not.toBeInTheDocument();
  });

  it("should display admin navigation to administrators", () => {
    renderNavigation({
      user: {
        ...customer,
        role: "admin",
      },
    });

    expect(
      screen.getByRole("link", {
        name: "Admin Dashboard",
      })
    ).toHaveAttribute("href", "/admin");
  });

 it("should display the admin role", () => {
  renderNavigation({
    user: {
      ...customer,
      role: "admin",
    },
  });

  expect(
    screen.getByText("Admin", {
      exact: true,
    })
  ).toBeInTheDocument();

  expect(
    screen.queryByText("Admin account")
  ).not.toBeInTheDocument();
});
  it("should call logout when the logout button is clicked", async () => {
    const user = userEvent.setup();

    const logout = vi.fn();

    renderNavigation({ logout });

    await user.click(
      screen.getByRole("button", {
        name: "Logout",
      })
    );

    expect(logout).toHaveBeenCalledOnce();
  });

  it("should report logout storage failures", async () => {
    const user = userEvent.setup();

    const logout = vi.fn(() => {
      throw new Error("Storage unavailable");
    });

    renderNavigation({ logout });

    await user.click(
      screen.getByRole("button", {
        name: "Logout",
      })
    );

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Unable to clear your session"
    );
  });

  it("should not render private navigation for anonymous users", () => {
    renderNavigation({
      user: null,
      status: "anonymous",
      isAuthenticated: false,
    });

    expect(
      screen.queryByRole("button", {
        name: "Logout",
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText("Test User")
    ).not.toBeInTheDocument();
  });

  it.each([
    {
      Layout: MainLayout,
      role: "customer" as const,
    },
    {
      Layout: AdminLayout,
      role: "admin" as const,
    },
  ])(
    "should integrate logout into the $role layout",
    ({ Layout, role }) => {
      render(
        <MemoryRouter>
          <AppProviders>
            <AuthContext.Provider
              value={{
                ...defaultAuth,
                user: {
                  ...customer,
                  role,
                },
              }}
            >
              <Routes>
                <Route element={<Layout />}>
                  <Route
                    path="/"
                    element={<h1>Test Page</h1>}
                  />
                </Route>
              </Routes>
            </AuthContext.Provider>
          </AppProviders>
        </MemoryRouter>
      );

      expect(
        screen.getByRole("button", {
          name: "Logout",
        })
      ).toBeInTheDocument();

      expect(
        screen.getByRole("heading", {
          name: "Test Page",
        })
      ).toBeInTheDocument();
    }
  );
  it("should display a fallback name when the user name is missing", () => {
  renderNavigation({
    user: {
      id: "customer-123",
      role: "customer",
    },
  });

  expect(
    screen.getByTitle("Customer")
  ).toHaveTextContent("Customer");
});
});
