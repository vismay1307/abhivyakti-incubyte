import {
  Link,
  NavLink,
  Outlet,
} from "react-router-dom";

import {
  LayoutDashboard,
  CalendarDays,
  ArrowLeft,
  Ticket,
} from "lucide-react";

import { ThemeToggle } from "../components/common/ThemeToggle";

import { AuthNavigation } from "../components/auth/AuthNavigation";

export function AdminLayout() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div
          className="
            mx-auto flex max-w-7xl
            flex-wrap items-center justify-between
            gap-4 px-4 py-4 sm:px-6 lg:px-8
          "
        >
          <Link
            to="/admin"
            className="flex items-center gap-2"
          >
            <Ticket
              size={24}
              className="text-accent-foreground"
              aria-hidden="true"
            />

            <span className="text-lg font-semibold">
              Abhivyakti Admin
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/events"
              className="
                inline-flex items-center gap-2
                text-sm text-muted-foreground
                hover:text-foreground
              "
            >
              <ArrowLeft
                size={16}
                aria-hidden="true"
              />

              Back to Events
            </Link>

            <AuthNavigation />

            <ThemeToggle />
          </div>
        </div>
      </header>

      <div
        className="
          mx-auto flex max-w-7xl flex-col
          gap-6 px-4 py-6 sm:px-6
          lg:flex-row lg:px-8
        "
      >
        <aside
          className="
            shrink-0 rounded-xl border
            border-sidebar-border bg-sidebar
            p-3 text-sidebar-foreground
            lg:w-60
          "
        >
          <p className="px-3 py-2 text-xs font-medium text-muted-foreground">
            ADMINISTRATION
          </p>

          <nav
            aria-label="Admin navigation"
            className="flex flex-wrap gap-2 lg:flex-col"
          >
            <NavLink
              to="/admin"
              end
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium ${
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "hover:bg-muted"
                }`
              }
            >
              <LayoutDashboard
                size={18}
                aria-hidden="true"
              />

              Dashboard
            </NavLink>

            <NavLink
              to="/admin/events"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium ${
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "hover:bg-muted"
                }`
              }
            >
              <CalendarDays
                size={18}
                aria-hidden="true"
              />

              Manage Events
            </NavLink>
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}