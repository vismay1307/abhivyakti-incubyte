import { useState } from "react";

import { Link } from "react-router-dom";

import {
  UserRound,
  LogOut,
  LayoutDashboard,
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";

export function AuthNavigation() {
  const {
    user,
    isAuthenticated,
    logout,
  } = useAuth();

  const [logoutError, setLogoutError] =
    useState<string | null>(null);

  if (!isAuthenticated || !user) {
    return null;
  }

  const isAdmin = user.role === "admin";

  const displayName =
    user.name?.trim() ||
    (isAdmin ? "Admin" : "Customer");

  function handleLogout() {
    setLogoutError(null);

    try {
      logout();
    } catch {
      setLogoutError(
        "Unable to clear your session. Please close this tab."
      );
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {isAdmin && (
          <Link
            to="/admin"
            className="
              inline-flex items-center gap-2
              rounded-lg border border-border
              px-3 py-2 text-sm font-medium
              hover:bg-accent-soft
            "
          >
            <LayoutDashboard
              size={16}
              aria-hidden="true"
            />

            Admin Dashboard
          </Link>
        )}

        <div className="flex min-w-0 items-center gap-2">
          <div
            className="
              flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-full bg-accent
              text-accent-foreground
            "
          >
            <UserRound
              size={18}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0">
            <p
              className="max-w-36 truncate text-sm font-medium"
              title={displayName}
            >
              {displayName}
            </p>

            <p className="text-xs text-muted-foreground">
              {isAdmin
                ? "Admin account"
                : "Customer account"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="
            inline-flex min-h-10 items-center
            justify-center gap-2 rounded-lg
            border border-border px-3 py-2
            text-sm font-medium
            transition-colors
            hover:border-destructive/40
            hover:bg-destructive/5
            hover:text-destructive
            focus-visible:outline-2
            focus-visible:outline-ring
          "
        >
          <LogOut size={16} aria-hidden="true" />

          Logout
        </button>
      </div>

      {logoutError && (
        <p
          role="alert"
          className="text-xs text-destructive"
        >
          {logoutError}
        </p>
      )}
    </div>
  );
}