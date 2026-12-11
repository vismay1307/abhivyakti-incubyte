import {
  describe,
  expect,
  it,
  vi,
  beforeEach,
} from "vitest";

import {
  CancellationService,
  type CancellationTransaction,
  type CancellationTransactionManager,
} from "../../../src/services/cancellation.service.js";

import type {
  Booking,
} from "../../../src/repositories/booking.repository.js";

import type {
  Event,
} from "../../../src/repositories/event.repository.js";

describe("Cancellation Service", () => {
  const userId =
    "550e8400-e29b-41d4-a716-446655440000";

  const anotherUserId =
    "550e8400-e29b-41d4-a716-446655440001";

  const eventId =
    "550e8400-e29b-41d4-a716-446655440002";

  const bookingId =
    "550e8400-e29b-41d4-a716-446655440003";

  const booking: Booking = {
    id: bookingId,
    user_id: userId,
    event_id: eventId,
    tickets: 2,
    total_price: "999.98",
    status: "confirmed",
    booking_date: new Date(),
    cancelled_at: null,
    updated_at: new Date(),
  };

  const event: Event = {
    id: eventId,
    event_code: "MUSIC2027",
    name: "Music Festival",
    venue: "Ahmedabad",
    category: "Music",
    event_date: new Date("2099-06-15T12:00:00Z"),
    ticket_price: "499.99",
    available_seats: 3,
    created_at: new Date(),
    updated_at: new Date(),
  };

  const cancelledBooking: Booking = {
    ...booking,
    status: "cancelled",
    cancelled_at: new Date(),
  };

  const transaction = {
    findBookingForUpdate:
      vi.fn<
        CancellationTransaction["findBookingForUpdate"]
      >(),

    findEventForUpdate:
      vi.fn<
        CancellationTransaction["findEventForUpdate"]
      >(),

    markAsCancelled:
      vi.fn<
        CancellationTransaction["markAsCancelled"]
      >(),

    restoreSeats:
      vi.fn<
        CancellationTransaction["restoreSeats"]
      >(),
  };

  const manager: CancellationTransactionManager = {
    run: async (callback) => callback(transaction),
  };

  const service = new CancellationService(manager);

  beforeEach(() => {
    vi.resetAllMocks();

    transaction.findBookingForUpdate
      .mockResolvedValue(booking);

    transaction.findEventForUpdate
      .mockResolvedValue(event);

    transaction.markAsCancelled
      .mockResolvedValue(cancelledBooking);

    transaction.restoreSeats
      .mockResolvedValue(true);
  });

  it("should cancel a confirmed booking", async () => {
    const result = await service.cancelBooking(
      userId,
      bookingId
    );

    expect(result).toMatchObject({
      id: bookingId,
      status: "cancelled",
      tickets: 2,
      totalPrice: "999.98",
    });
  });

  it("should lock the booking before cancellation", async () => {
    await service.cancelBooking(userId, bookingId);

    expect(transaction.findBookingForUpdate)
      .toHaveBeenCalledWith(bookingId);
  });

  it("should restore the original number of booked tickets", async () => {
    await service.cancelBooking(userId, bookingId);

    expect(transaction.restoreSeats)
      .toHaveBeenCalledWith(eventId, 2);
  });

  it("should reject a nonexistent booking", async () => {
    transaction.findBookingForUpdate
      .mockResolvedValue(null);

    await expect(
      service.cancelBooking(userId, bookingId)
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });

    expect(transaction.restoreSeats)
      .not.toHaveBeenCalled();
  });

  it("should reject cancellation by another user", async () => {
    await expect(
      service.cancelBooking(anotherUserId, bookingId)
    ).rejects.toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN",
    });

    expect(transaction.markAsCancelled)
      .not.toHaveBeenCalled();

    expect(transaction.restoreSeats)
      .not.toHaveBeenCalled();
  });

  it("should reject an already cancelled booking", async () => {
    transaction.findBookingForUpdate
      .mockResolvedValue(cancelledBooking);

    await expect(
      service.cancelBooking(userId, bookingId)
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "BOOKING_ALREADY_CANCELLED",
    });

    expect(transaction.restoreSeats)
      .not.toHaveBeenCalled();
  });

  it("should reject cancellation after event start", async () => {
    transaction.findEventForUpdate.mockResolvedValue({
      ...event,
      event_date: new Date("2000-01-01T10:00:00Z"),
    });

    await expect(
      service.cancelBooking(userId, bookingId)
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "EVENT_ALREADY_STARTED",
    });

    expect(transaction.markAsCancelled)
      .not.toHaveBeenCalled();

    expect(transaction.restoreSeats)
      .not.toHaveBeenCalled();
  });

  it("should reject cancellation at the event start time", async () => {
    transaction.findEventForUpdate.mockResolvedValue({
      ...event,
      event_date: new Date(),
    });

    await expect(
      service.cancelBooking(userId, bookingId)
    ).rejects.toMatchObject({
      code: "EVENT_ALREADY_STARTED",
    });
  });

  it("should reject when the associated event is missing", async () => {
    transaction.findEventForUpdate
      .mockResolvedValue(null);

    await expect(
      service.cancelBooking(userId, bookingId)
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });
  });

  it("should not restore seats if status update fails", async () => {
    transaction.markAsCancelled
      .mockResolvedValue(null);

    await expect(
      service.cancelBooking(userId, bookingId)
    ).rejects.toMatchObject({
      code: "BOOKING_ALREADY_CANCELLED",
    });

    expect(transaction.restoreSeats)
      .not.toHaveBeenCalled();
  });

  it("should throw when seat restoration fails", async () => {
    transaction.restoreSeats.mockResolvedValue(false);

    await expect(
      service.cancelBooking(userId, bookingId)
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "SEAT_RESTORATION_FAILED",
    });
  });

  it("should propagate database failures", async () => {
    transaction.restoreSeats.mockRejectedValue(
      new Error("Database failure")
    );

    await expect(
      service.cancelBooking(userId, bookingId)
    ).rejects.toThrow("Database failure");
  });
});