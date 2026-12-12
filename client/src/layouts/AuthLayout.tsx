import {
  Link,
  Outlet,
} from "react-router-dom";
import { ThemeToggle } from "../components/common/ThemeToggle";
export function AuthLayout() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
<div className="absolute right-4 top-4 sm:right-6 sm:top-6">
    <ThemeToggle />
  </div>
      <div className="w-full max-w-md space-y-8">

        <div className="space-y-2 text-center">

          <Link
            to="/events"
            className="text-3xl font-bold tracking-tight"
          >
            Abhivyakti
          </Link>

          <p className="text-sm text-muted-foreground">
            Event Ticket Booking System
          </p>

        </div>

        <section className="space-y-6 rounded-xl border border-border bg-card p-6 sm:p-8">
          <Outlet />
        </section>

      </div>

    </main>
  );
}