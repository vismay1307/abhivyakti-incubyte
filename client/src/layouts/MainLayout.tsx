import {
  Link,
  NavLink,
  Outlet,
} from "react-router-dom";
import { ThemeToggle } from "../components/common/ThemeToggle";
export function MainLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground">

      <header className="border-b border-border bg-card">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">

          <Link
            to="/events"
            className="text-xl font-bold tracking-tight"
          >
            Abhivyakti
          </Link>

          <nav
            aria-label="Main navigation"
            className="flex flex-wrap items-center gap-5 text-sm font-medium"
          >
            <NavLink
              to="/events"
              className={({ isActive }) =>
                isActive
                  ? "text-foreground underline decoration-primary decoration-2 underline-offset-8"
                  : "text-muted-foreground hover:text-foreground"
              }
            >
              Events
            </NavLink>

            <NavLink
              to="/my-bookings"
              className={({ isActive }) =>
                isActive
                  ? "text-foreground underline decoration-primary decoration-2 underline-offset-8"
                  : "text-muted-foreground hover:text-foreground"
              }
            >
              My Bookings
            </NavLink>

            <Link
              to="/login"
              className="rounded-lg border border-primary-border bg-primary px-5 py-2.5 text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              Login
            </Link>
            <ThemeToggle />
          </nav>

        </div>

      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <Outlet />
      </main>

    </div>
  );
}