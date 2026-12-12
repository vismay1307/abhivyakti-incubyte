import { useState } from "react";

import {
  CircleAlert,
  CircleCheck,
  RefreshCw,
  X,
} from "lucide-react";

import { useQueryClient } from "@tanstack/react-query";

import { useAuth } from "../../hooks/useAuth";

import { useMyBookings } from "../../hooks/useBookings";

import { bookingQueryKeys } from "../../api/booking-query-keys";

import { BookingCard } from "../../components/bookings/BookingCard";

import { CancelBookingDialog } from "../../components/bookings/CancelBookingDialog";

import {
  BookingsLoading,
  BookingsError,
  BookingsEmpty,
} from "../../components/bookings/BookingListStates";

import { getApiErrorMessage } from "../../utils/api-error";

import type {
  Booking,
  BookingHistory,
} from "../../types/booking.types";

export function MyBookingsPage() {
  const { user } = useAuth();

  const queryClient = useQueryClient();

  const [selectedBookingId, setSelectedBookingId] =
    useState<string | null>(null);

  const [successMessage, setSuccessMessage] =
    useState("");

  const {
    data,
    isPending,
    isError,
    isFetching,
    error,
    refetch,
  } = useMyBookings(user?.id);

  const bookings = data ?? [];

  const hasData = data !== undefined;

  const selectedBooking = bookings.find(
    (booking) => booking.id === selectedBookingId
  );

  const confirmedCount = bookings.filter(
    (booking) => booking.status === "confirmed"
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => booking.status === "cancelled"
  ).length;

  const summary = [
    {
      label: "Total bookings",
      value: bookings.length,
    },
    {
      label: "Confirmed bookings",
      value: confirmedCount,
    },
    {
      label: "Cancelled bookings",
      value: cancelledCount,
    },
  ];

  function openCancellation(
    booking: BookingHistory
  ) {
    setSuccessMessage("");
    setSelectedBookingId(booking.id);
  }

  function handleCancelled(
    cancelledBooking: Booking
  ) {
    if (user?.id) {
      // Update the cached booking using the
      // authoritative backend response.
      queryClient.setQueryData<BookingHistory[]>(
        bookingQueryKeys.mine(user.id),
        (previous) =>
          previous?.map((booking) =>
            booking.id === cancelledBooking.id
              ? {
                  ...booking,
                  ...cancelledBooking,
                }
              : booking
          )
      );
    }

    setSelectedBookingId(null);

    setSuccessMessage(
      "Booking cancelled successfully."
    );
  }

  return (
    <section className="mx-auto max-w-7xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            My Bookings
          </h1>

          <p className="text-sm text-muted-foreground">
            View and manage your event reservations.
          </p>
        </div>

        {hasData && (
          <button
            type="button"
            aria-label="Refresh bookings"
            disabled={isFetching}
            onClick={() => void refetch()}
            className="
              inline-flex min-h-10 items-center gap-2
              rounded-lg border border-border
              bg-card px-4 py-2 text-sm
              hover:bg-accent-soft
              disabled:opacity-50
            "
          >
            <RefreshCw
              size={16}
              aria-hidden="true"
              className={
                isFetching ? "animate-spin" : ""
              }
            />

            Refresh
          </button>
        )}
      </header>

      {successMessage && (
        <div
          role="status"
          className="
            flex items-center justify-between gap-3
            rounded-lg border border-success/30
            bg-success/10 p-4 text-sm text-success
          "
        >
          <div className="flex items-center gap-2">
            <CircleCheck
              size={18}
              aria-hidden="true"
              className="shrink-0"
            />

            <span>{successMessage}</span>
          </div>

          <button
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSuccessMessage("")}
            className="rounded p-1"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {isPending && <BookingsLoading />}

      {isError && !hasData && (
        <BookingsError
          message={getApiErrorMessage(
            error,
            "Unable to load your bookings."
          )}
          onRetry={() => void refetch()}
          isFetching={isFetching}
        />
      )}

      {hasData && (
        <>
          <section
            aria-label="Booking summary"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            {summary.map((item) => (
              <div
                key={item.label}
                className="
                  rounded-xl border border-border
                  bg-card p-5
                "
              >
                <p className="text-sm text-muted-foreground">
                  {item.label}
                </p>

                <p className="mt-2 text-3xl font-semibold">
                  {item.value}
                </p>
              </div>
            ))}
          </section>

          {isError && (
            <div
              role="alert"
              className="
                flex items-start gap-3
                rounded-lg border border-border
                bg-card p-4 text-sm
              "
            >
              <CircleAlert
                size={18}
                className="shrink-0 text-destructive"
                aria-hidden="true"
              />

              <div>
                <p className="font-medium">
                  Unable to refresh bookings
                </p>

                <p className="mt-1 text-muted-foreground">
                  Showing your previously loaded
                  bookings.
                </p>
              </div>
            </div>
          )}

          {bookings.length === 0 ? (
            <BookingsEmpty />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {bookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  onCancel={openCancellation}
                />
              ))}
            </div>
          )}
        </>
      )}

      {selectedBooking && (
        <CancelBookingDialog
          key={selectedBooking.id}
          booking={selectedBooking}
          onClose={() =>
            setSelectedBookingId(null)
          }
          onCancelled={handleCancelled}
        />
      )}
    </section>
  );
}