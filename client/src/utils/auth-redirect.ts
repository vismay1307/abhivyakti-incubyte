import type { UserRole } from "../types/auth.types";

export function getLoginRedirect(
  state: unknown,
  role: UserRole
): string {
  const fallback =
    role === "admin" ? "/admin" : "/events";

  if (
    typeof state !== "object" ||
    state === null ||
    !("from" in state)
  ) {
    return fallback;
  }

  const from = state.from;

  if (
    typeof from !== "object" ||
    from === null ||
    !("pathname" in from) ||
    typeof from.pathname !== "string"
  ) {
    return fallback;
  }

  const pathname = from.pathname;

  const customerRoutes = [
    "/events",
    "/my-bookings",
  ];

  const isAdminRoute =
    pathname === "/admin" ||
    pathname === "/admin/events" ||
    pathname === "/admin/events/create" ||
    /^\/admin\/events\/[a-zA-Z0-9-]+\/edit$/.test(
      pathname
    );

  const isAllowed =
    customerRoutes.includes(pathname) ||
    (role === "admin" && isAdminRoute);

  if (!isAllowed) {
    return fallback;
  }

  const search =
    "search" in from &&
    typeof from.search === "string" &&
    from.search.startsWith("?")
      ? from.search
      : "";

  const hash =
    "hash" in from &&
    typeof from.hash === "string" &&
    from.hash.startsWith("#")
      ? from.hash
      : "";

  return `${pathname}${search}${hash}`;
}