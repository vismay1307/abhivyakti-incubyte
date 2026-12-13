import {
  Routes,
  Route,
} from "react-router-dom";

// Layouts
import { MainLayout } from "../layouts/MainLayout";
import { AuthLayout } from "../layouts/AuthLayout";
import { AdminLayout } from "../layouts/AdminLayout";

// Public pages
import { LandingPage } from "../pages/landing/LandingPage";

// Authentication pages
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage";

// Customer pages
import { EventsPage } from "../pages/events/EventsPage";
import { MyBookingsPage } from "../pages/bookings/MyBookingsPage";

// Admin pages
import { AdminDashboardPage } from "../pages/admin/AdminDashboardPage";
import { ManageEventsPage } from "../pages/admin/ManageEventsPage";
import { CreateEventPage } from "../pages/admin/CreateEventPage";
import { EditEventPage } from "../pages/admin/EditEventPage";

// Error pages
import { NotFoundPage } from "../pages/NotFoundPage";
import { ForbiddenPage } from "../pages/ForbiddenPage";

// Route guards
import { ProtectedRoute } from "./ProtectedRoute";
import { GuestRoute } from "./GuestRoute";
import { AdminRoute } from "./AdminRoute";

export function AppRoutes() {
  return (
    <Routes>

      {/* Public landing page */}

      <Route
        path="/"
        element={<LandingPage />}
      />

      {/* Guest-only routes */}

      <Route element={<GuestRoute />}>

        <Route element={<AuthLayout />}>

          <Route
            path="/login"
            element={<LoginPage />}
          />

          <Route
            path="/register"
            element={<RegisterPage />}
          />

          <Route
            path="/forgot-password"
            element={<ForgotPasswordPage />}
          />

        </Route>

      </Route>

      {/* Authenticated user routes */}

      <Route element={<ProtectedRoute />}>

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

      </Route>

      {/* Admin-only routes */}

      <Route element={<AdminRoute />}>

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

      </Route>

      {/* Error pages */}

      <Route
        path="/forbidden"
        element={<ForbiddenPage />}
      />

      <Route
        path="*"
        element={<NotFoundPage />}
      />

    </Routes>
  );
}