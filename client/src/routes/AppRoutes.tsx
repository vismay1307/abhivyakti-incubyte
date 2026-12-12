import {
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { AuthLayout } from "../layouts/AuthLayout";
import { MainLayout } from "../layouts/MainLayout";
import { AdminLayout } from "../layouts/AdminLayout";

import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";

import { EventsPage } from "../pages/events/EventsPage";
import { MyBookingsPage } from "../pages/bookings/MyBookingsPage";

import { AdminDashboardPage } from "../pages/admin/AdminDashboardPage";
import { ManageEventsPage } from "../pages/admin/ManageEventsPage";
import { CreateEventPage } from "../pages/admin/CreateEventPage";
import { EditEventPage } from "../pages/admin/EditEventPage";

import { NotFoundPage } from "../pages/NotFoundPage";

export function AppRoutes() {
  return (
    <Routes>

      {/* Default route */}
      <Route
        path="/"
        element={<Navigate to="/events" replace />}
      />

      {/* Authentication routes */}
      <Route element={<AuthLayout />}>

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/register"
          element={<RegisterPage />}
        />

      </Route>

      {/* Customer routes */}
      <Route element={<MainLayout />}>

        <Route
          path="/events"
          element={<EventsPage />}
        />

        <Route
          path="/my-bookings"
          element={<MyBookingsPage />}
        />

      </Route>

      {/* Admin routes */}
      <Route
        path="/admin"
        element={<AdminLayout />}
      >

        <Route
          index
          element={<AdminDashboardPage />}
        />

        <Route
          path="events"
          element={<ManageEventsPage />}
        />

        <Route
          path="events/create"
          element={<CreateEventPage />}
        />

        <Route
          path="events/:id/edit"
          element={<EditEventPage />}
        />

      </Route>

      {/* Unknown routes */}
      <Route
        path="*"
        element={<NotFoundPage />}
      />

    </Routes>
  );
}