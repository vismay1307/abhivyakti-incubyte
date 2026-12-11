import {
  describe,
  expect,
  it,
  vi,
  beforeEach,
} from "vitest";

import {
  BookingService,
  type BookingTransaction,
  type BookingTransactionManager,
} from "../../../src/services/booking.service.js";

import type {
  Event,
} from "../../../src/repositories/event.repository.js";

import type {
  Booking,
} from "../../../src/repositories/booking.repository.js";

describe("Booking Service", () => {
  const userId = "550e8400-e29b-41d4-a716-446655440000";
  const eventId = "550e8400-e29b-41d4-a716-446655440001";
  const bookingId = "550e8400-e29b-41d4-a716-446655440002";

  const event: Event = {
    id: eventId,
    event_code: "MUSIC2027",
    name: "Music Festival",
    venue: "Ahmedabad",
    category: "Music",
    event_date: new Date("2099-06-15T12:00:00Z"),
    ticket_price: "499.99",
    available_seats: 100,
    created_at: new Date(),
    updated_at: new Date(),
  };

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

  const transaction = {
    findEventForUpdate:
      vi.fn<BookingTransaction["findEventForUpdate"]>(),

    deductSeats:
      vi.fn<BookingTransaction["deductSeats"]>(),

    createBooking:
      vi.fn<BookingTransaction["createBooking"]>(),
  };

  const transactionManager: BookingTransactionManager = {
    run: async (callback) => callback(transaction),
  };

  const service = new BookingService(transactionManager);

  beforeEach(() => {
    vi.resetAllMocks();

    transaction.findEventForUpdate.mockResolvedValue(event);
    transaction.deductSeats.mockResolvedValue(true);
    transaction.createBooking.mockResolvedValue(booking);
  });

  it("should create a confirmed booking", async () => {
    const result = await service.bookEvent(
      userId,
      eventId,
      { tickets: 2 }
    );

    expect(result).toMatchObject({
      id: bookingId,
      userId,
      eventId,
      tickets: 2,
      totalPrice: "999.98",
      status: "confirmed",
    });
  });

  it("should lock the event before booking", async () => {
    await service.bookEvent(userId, eventId, {
      tickets: 2,
    });

    expect(
      transaction.findEventForUpdate
    ).toHaveBeenCalledWith(eventId);
  });

  it("should deduct the requested number of seats", async () => {
    await service.bookEvent(userId, eventId, {
      tickets: 2,
    });

    expect(transaction.deductSeats)
      .toHaveBeenCalledWith(eventId, 2);
  });

  it("should calculate total price using event price", async () => {
    await service.bookEvent(userId, eventId, {
      tickets: 2,
    });

    expect(transaction.createBooking)
      .toHaveBeenCalledWith({
        user_id: userId,
        event_id: eventId,
        tickets: 2,
        total_price: "999.98",
      });
  });

  it("should deduct seats before creating booking", async () => {
    await service.bookEvent(userId, eventId, {
      tickets: 2,
    });

    expect(transaction.deductSeats)
      .toHaveBeenCalledBefore(transaction.createBooking);
  });

  it("should reject a nonexistent event", async () => {
    transaction.findEventForUpdate.mockResolvedValue(null);

    await expect(
      service.bookEvent(userId, eventId, { tickets: 2 })
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });

    expect(transaction.deductSeats).not.toHaveBeenCalled();
    expect(transaction.createBooking).not.toHaveBeenCalled();
  });

  it("should reject a past event", async () => {
    transaction.findEventForUpdate.mockResolvedValue({
      ...event,
      event_date: new Date("2000-01-01T10:00:00Z"),
    });

    await expect(
      service.bookEvent(userId, eventId, { tickets: 2 })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "EVENT_ALREADY_STARTED",
    });

    expect(transaction.deductSeats).not.toHaveBeenCalled();
    expect(transaction.createBooking).not.toHaveBeenCalled();
  });

  it("should reject an event starting at the current time", async () => {
    transaction.findEventForUpdate.mockResolvedValue({
      ...event,
      event_date: new Date(),
    });

    await expect(
      service.bookEvent(userId, eventId, { tickets: 2 })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "EVENT_ALREADY_STARTED",
    });
  });

  it("should reject insufficient available seats", async () => {
    transaction.findEventForUpdate.mockResolvedValue({
      ...event,
      available_seats: 1,
    });

    await expect(
      service.bookEvent(userId, eventId, { tickets: 2 })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "INSUFFICIENT_SEATS",
    });

    expect(transaction.deductSeats).not.toHaveBeenCalled();
    expect(transaction.createBooking).not.toHaveBeenCalled();
  });

  it("should reject a sold-out event", async () => {
    transaction.findEventForUpdate.mockResolvedValue({
      ...event,
      available_seats: 0,
    });

    await expect(
      service.bookEvent(userId, eventId, { tickets: 1 })
    ).rejects.toMatchObject({
      code: "INSUFFICIENT_SEATS",
    });
  });

  it("should allow booking all remaining seats", async () => {
    transaction.findEventForUpdate.mockResolvedValue({
      ...event,
      available_seats: 2,
    });

    await expect(
      service.bookEvent(userId, eventId, { tickets: 2 })
    ).resolves.toMatchObject({
      status: "confirmed",
    });
  });

  it.each([0, -1, 1.5, NaN, Infinity, 2147483648])(
    "should reject invalid ticket quantity: %s",
    async (tickets) => {
      await expect(
        service.bookEvent(userId, eventId, { tickets })
      ).rejects.toMatchObject({
        statusCode: 400,
        code: "VALIDATION_ERROR",
      });

      expect(
        transaction.findEventForUpdate
      ).not.toHaveBeenCalled();
    }
  );

  it("should support free event bookings", async () => {
    transaction.findEventForUpdate.mockResolvedValue({
      ...event,
      ticket_price: "0.00",
    });

    await service.bookEvent(userId, eventId, {
      tickets: 2,
    });

    expect(transaction.createBooking)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          total_price: "0.00",
        })
      );
  });

  it("should calculate decimal prices exactly", async () => {
    transaction.findEventForUpdate.mockResolvedValue({
      ...event,
      ticket_price: "0.10",
    });

    await service.bookEvent(userId, eventId, {
      tickets: 3,
    });

    expect(transaction.createBooking)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          total_price: "0.30",
        })
      );
  });

  it("should calculate large prices without precision loss", async () => {
    transaction.findEventForUpdate.mockResolvedValue({
      ...event,
      ticket_price: "9999999999.99",
      available_seats: 2147483647,
    });

    await service.bookEvent(userId, eventId, {
      tickets: 2147483647,
    });

    expect(transaction.createBooking)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          total_price: "21474836469978525163.53",
        })
      );
  });

  it("should reject when seat deduction fails", async () => {
    transaction.deductSeats.mockResolvedValue(false);

    await expect(
      service.bookEvent(userId, eventId, { tickets: 2 })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "INSUFFICIENT_SEATS",
    });

    expect(transaction.createBooking).not.toHaveBeenCalled();
  });

  it("should propagate booking insertion errors", async () => {
    transaction.createBooking.mockRejectedValue(
      new Error("Database failure")
    );

    await expect(
      service.bookEvent(userId, eventId, { tickets: 2 })
    ).rejects.toThrow("Database failure");
  });
});