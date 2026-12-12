import {
  Link,
  NavLink,
  Outlet,
} from "react-router-dom";

import { Ticket } from "lucide-react";

import { ThemeToggle } from "../components/common/ThemeToggle";

import { AuthNavigation } from "../components/auth/AuthNavigation";

export function MainLayout() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div
          className="
            mx-auto flex max-w-7xl
            flex-wrap items-center justify-between
            gap-x-6 gap-y-4 px-4 py-4
            sm:px-6 lg:px-8
          "
        >
          <Link
            to="/events"
            className="inline-flex items-center gap-2"
          >
            <Ticket
              size={25}
              className="text-accent-foreground"
              aria-hidden="true"
            />

            <span className="text-xl font-semibold tracking-tight">
              Abhivyakti
            </span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="
              order-3 flex w-full
              flex-wrap items-center gap-2
              lg:order-none lg:w-auto
            "
          >
            <NavLink
              to="/events"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`
              }
            >
              Events
            </NavLink>

            <NavLink
              to="/my-bookings"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`
              }
            >
              My Bookings
            </NavLink>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <AuthNavigation />

            <ThemeToggle />
          </div>
        </div>
      </header>

      <main
        className="
          mx-auto max-w-7xl
          px-4 py-8 sm:px-6 lg:px-8
        "
      >
        <Outlet />
      </main>
    </div>
  );
}