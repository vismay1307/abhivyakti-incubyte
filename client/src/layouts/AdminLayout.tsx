import {
  Link,
  NavLink,
  Outlet,
} from "react-router-dom";
import { ThemeToggle } from "../components/common/ThemeToggle";
export function AdminLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground">

      <header className="border-b border-border bg-card">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">

          <Link
            to="/admin"
            className="text-xl font-bold"
          >
            Abhivyakti Admin
          </Link>

          <Link
            to="/events"
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent-soft"
          >
            Back to Events
          </Link>
          <ThemeToggle />

        </div>

      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">

        <aside className="w-full shrink-0 lg:w-56">

          <nav
            aria-label="Admin navigation"
            className="flex flex-col gap-2 rounded-xl border border-sidebar-border bg-sidebar p-4 text-sidebar-foreground"
          >
            <NavLink
              to="/admin"
              end
              className={({ isActive }) =>
                `rounded-lg px-4 py-3 text-sm font-medium ${
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "hover:bg-sidebar-accent"
                }`
              }
            >
              Dashboard
            </NavLink>

            <NavLink
              to="/admin/events"
              className={({ isActive }) =>
                `rounded-lg px-4 py-3 text-sm font-medium ${
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "hover:bg-sidebar-accent"
                }`
              }
            >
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