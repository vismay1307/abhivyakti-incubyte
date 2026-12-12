import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

import { AuthLoading } from "../components/auth/AuthLoading";

import { AuthSessionError } from "../components/auth/AuthSessionError";

export function AdminRoute() {
  const {
    user,
    status,
    isAuthenticated,
  } = useAuth();

  const location = useLocation();

  if (status === "checking") {
    return <AuthLoading />;
  }

  if (status === "error") {
    return <AuthSessionError />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (user?.role !== "admin") {
    return (
      <Navigate
        to="/forbidden"
        replace
      />
    );
  }

  return <Outlet />;
}