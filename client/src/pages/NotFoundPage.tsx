import { Link } from "react-router-dom";
import { ThemeToggle } from "../components/common/ThemeToggle";
export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
<div className="absolute right-4 top-4">
  <ThemeToggle />
</div>
      <span className="text-6xl font-bold text-primary">
        404
      </span>

      <h1 className="text-3xl font-semibold">
        Page Not Found
      </h1>

      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        The page you are looking for does not exist
        or may have been moved.
      </p>

      <Link
        to="/events"
        className="rounded-lg border border-primary-border bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
      >
        Back to Events
      </Link>

    </main>
  );
}