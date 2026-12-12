import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">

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