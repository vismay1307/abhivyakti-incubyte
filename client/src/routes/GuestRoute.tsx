import {
  Navigate,
  Outlet,
} from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

import { AuthLoading } from "../components/auth/AuthLoading";

import { AuthSessionError } from "../components/auth/AuthSessionError";

export function GuestRoute() {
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

  if (isAuthenticated) {
    return (
      <Navigate
        to={
          user?.role === "admin"
            ? "/admin"
            : "/events"
        }
        replace
      />
    );
  }

  return <Outlet />;
}