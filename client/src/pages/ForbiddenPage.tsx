import { ShieldAlert } from "lucide-react";

import { Link } from "react-router-dom";

export function ForbiddenPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center">

        <ShieldAlert
          size={48}
          className="mx-auto mb-5 text-primary"
          aria-hidden="true"
        />

        <p className="text-sm font-medium text-muted-foreground">
          Error 403
        </p>

        <h1 className="mt-2 text-3xl font-semibold">
          Access Denied
        </h1>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          You do not have permission to access
          this page.
        </p>

        <Link
          to="/events"
          className="mt-8 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          Back to Events
        </Link>

      </div>
    </main>
  );
}