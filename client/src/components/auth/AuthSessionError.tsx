import { useState } from "react";

import { WifiOff } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";

export function AuthSessionError() {
  const { retrySession, logout } = useAuth();

  const [logoutError, setLogoutError] =
    useState<string | null>(null);

  function handleLogout() {
    try {
      logout();
    } catch {
      setLogoutError(
        "Unable to clear your session. Please close this tab."
      );
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center">

        <WifiOff
          size={36}
          className="mx-auto mb-5 text-muted-foreground"
          aria-hidden="true"
        />

        <h1 className="text-xl font-semibold">
          Unable to verify your session
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          We could not verify your authentication.
          Please try again or sign out.
        </p>

        {logoutError && (
          <p
            role="alert"
            className="mt-4 text-sm text-destructive"
          >
            {logoutError}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3">

          <button
            type="button"
            onClick={() => void retrySession()}
            className="rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            Try Again
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-border px-4 py-3 text-sm font-medium hover:bg-accent-soft"
          >
            Sign Out
          </button>

        </div>
      </div>
    </div>
  );
}