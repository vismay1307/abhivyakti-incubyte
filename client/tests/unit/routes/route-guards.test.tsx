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
  MemoryRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import {
  AuthContext,
  type AuthContextValue,
} from "../../../src/context/AuthContext";

import { ProtectedRoute } from "../../../src/routes/ProtectedRoute";

import { GuestRoute } from "../../../src/routes/GuestRoute";

import { AdminRoute } from "../../../src/routes/AdminRoute";

const customer = {
  id: "customer-123",
  role: "customer" as const,
};

const admin = {
  id: "admin-123",
  role: "admin" as const,
};

const defaultAuth: AuthContextValue = {
  user: null,

  status: "anonymous",

  isAuthenticated: false,

  isLoading: false,

  login: vi.fn(),

  completeLogin: vi.fn(),

  logout: vi.fn(),

  retrySession: vi.fn(),
};

function LoginPage() {
  const location = useLocation();

  return (
    <>
      <h1>Login</h1>

      <p data-testid="redirect-from">
        {location.state?.from?.pathname}
      </p>
    </>
  );
}

function renderGuard(
  path: string,
  auth: Partial<AuthContextValue> = {}
) {
  return render(
    <AuthContext.Provider
      value={{
        ...defaultAuth,
        ...auth,
      }}
    >
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route
              path="/login"
              element={<LoginPage />}
            />

            <Route
              path="/register"
              element={<h1>Register</h1>}
            />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route
              path="/events"
              element={<h1>Events</h1>}
            />

            <Route
              path="/my-bookings"
              element={<h1>My Bookings</h1>}
            />
          </Route>

          <Route element={<AdminRoute />}>
            <Route
              path="/admin"
              element={<h1>Admin Dashboard</h1>}
            />
          </Route>

          <Route
            path="/forbidden"
            element={<h1>Access Denied</h1>}
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe("ProtectedRoute", () => {
  it("should redirect anonymous users to login", () => {
    renderGuard("/events");

    expect(
      screen.getByRole("heading", {
        name: "Login",
      })
    ).toBeInTheDocument();
  });

  it("should preserve the originally requested route", () => {
    renderGuard("/my-bookings");

    expect(
      screen.getByTestId("redirect-from")
    ).toHaveTextContent("/my-bookings");
  });

  it("should allow authenticated customers", () => {
    renderGuard("/events", {
      user: customer,
      status: "authenticated",
      isAuthenticated: true,
    });

    expect(
      screen.getByRole("heading", {
        name: "Events",
      })
    ).toBeInTheDocument();
  });

  it("should allow authenticated admins", () => {
    renderGuard("/events", {
      user: admin,
      status: "authenticated",
      isAuthenticated: true,
    });

    expect(
      screen.getByRole("heading", {
        name: "Events",
      })
    ).toBeInTheDocument();
  });

  it("should wait while authentication is being verified", () => {
    renderGuard("/events", {
      status: "checking",
      isLoading: true,
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Checking your session");

    expect(
      screen.queryByRole("heading", {
        name: "Login",
      })
    ).not.toBeInTheDocument();
  });

  it("should display a retry option after verification failure", async () => {
    const user = userEvent.setup();

    const retrySession = vi.fn();

    renderGuard("/events", {
      status: "error",
      retrySession,
    });

    await user.click(
      screen.getByRole("button", {
        name: "Try Again",
      })
    );

    expect(retrySession).toHaveBeenCalledOnce();
  });
});

describe("GuestRoute", () => {
  it("should allow anonymous users to access login", () => {
    renderGuard("/login");

    expect(
      screen.getByRole("heading", {
        name: "Login",
      })
    ).toBeInTheDocument();
  });

  it("should allow anonymous users to access registration", () => {
    renderGuard("/register");

    expect(
      screen.getByRole("heading", {
        name: "Register",
      })
    ).toBeInTheDocument();
  });

  it("should redirect authenticated customers to events", () => {
    renderGuard("/login", {
      user: customer,
      status: "authenticated",
      isAuthenticated: true,
    });

    expect(
      screen.getByRole("heading", {
        name: "Events",
      })
    ).toBeInTheDocument();
  });

  it("should redirect authenticated admins to the admin dashboard", () => {
    renderGuard("/login", {
      user: admin,
      status: "authenticated",
      isAuthenticated: true,
    });

    expect(
      screen.getByRole("heading", {
        name: "Admin Dashboard",
      })
    ).toBeInTheDocument();
  });

  it("should wait during session verification", () => {
    renderGuard("/login", {
      status: "checking",
      isLoading: true,
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Checking your session");
  });
});

describe("AdminRoute", () => {
  it("should redirect anonymous users to login", () => {
    renderGuard("/admin");

    expect(
      screen.getByRole("heading", {
        name: "Login",
      })
    ).toBeInTheDocument();
  });

  it("should deny access to authenticated customers", () => {
    renderGuard("/admin", {
      user: customer,
      status: "authenticated",
      isAuthenticated: true,
    });

    expect(
      screen.getByRole("heading", {
        name: "Access Denied",
      })
    ).toBeInTheDocument();
  });

  it("should allow authenticated admins", () => {
    renderGuard("/admin", {
      user: admin,
      status: "authenticated",
      isAuthenticated: true,
    });

    expect(
      screen.getByRole("heading", {
        name: "Admin Dashboard",
      })
    ).toBeInTheDocument();
  });

  it("should wait while authentication is being verified", () => {
    renderGuard("/admin", {
      status: "checking",
      isLoading: true,
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Checking your session");
  });

  it("should not allow access during session verification errors", () => {
    renderGuard("/admin", {
      status: "error",
    });

    expect(
      screen.getByRole("button", {
        name: "Try Again",
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", {
        name: "Admin Dashboard",
      })
    ).not.toBeInTheDocument();
  });
});
