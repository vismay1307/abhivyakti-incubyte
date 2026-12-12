import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

import { AuthLoading } from "../components/auth/AuthLoading";

import { AuthSessionError } from "../components/auth/AuthSessionError";

import { getLoginRedirect } from "../utils/auth-redirect";

export function GuestRoute() {
  const location = useLocation();

  const {
    user,
    status,
    isAuthenticated,
  } = useAuth();

  if (status === "checking") {
    return <AuthLoading />;
  }

  if (status === "error") {
    return <AuthSessionError />;
  }

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={getLoginRedirect(
          location.state,
          user.role
        )}
        replace
      />
    );
  }

  return <Outlet />;
}