import { describe, expect, it } from "vitest";

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";

import { env } from "../../../src/config/env";

import {
  bookEvent,
  getMyBookings,
  cancelBooking,
} from "../../../src/api/bookings.api.ts";

import {
  bookingFixture,
  bookingHistoryFixture,
  cancelledBookingFixture,
} from "../../mocks/booking.fixture";

import {
  eventFixture,
} from "../../mocks/event.fixture";

const BASE_URL = env.VITE_API_URL;

describe("Bookings API", () => {
  it("should book tickets for an event", async () => {
    server.use(
      http.post(
        `${BASE_URL}/events/${eventFixture.id}/book`,
        async ({ request }) => {
          expect(await request.json()).toEqual({
            tickets: 2,
          });

          return HttpResponse.json(
            {
              success: true,
              message: "Booking confirmed successfully",
              data: bookingFixture,
            },
            { status: 201 }
          );
        }
      )
    );

    const booking = await bookEvent(
      eventFixture.id,
      { tickets: 2 }
    );

    expect(booking).toEqual(bookingFixture);
  });

  it("should preserve the exact total price returned by the backend", async () => {
    server.use(
      http.post(
        `${BASE_URL}/events/${eventFixture.id}/book`,
        () =>
          HttpResponse.json(
            {
              success: true,
              data: {
                ...bookingFixture,
                totalPrice: "998.50",
              },
            },
            { status: 201 }
          )
      )
    );

    const booking = await bookEvent(
      eventFixture.id,
      { tickets: 2 }
    );

    expect(booking.totalPrice).toBe("998.50");
  });

  it("should propagate insufficient seats errors", async () => {
    server.use(
      http.post(
        `${BASE_URL}/events/${eventFixture.id}/book`,
        () =>
          HttpResponse.json(
            {
              success: false,
              error: {
                code: "INSUFFICIENT_SEATS",
                message: "Insufficient available seats",
              },
            },
            { status: 409 }
          )
      )
    );

    await expect(
      bookEvent(eventFixture.id, {
        tickets: 2,
      })
    ).rejects.toMatchObject({
      response: {
        status: 409,
        data: {
          error: {
            code: "INSUFFICIENT_SEATS",
          },
        },
      },
    });
  });

  it("should propagate started event errors", async () => {
    server.use(
      http.post(
        `${BASE_URL}/events/${eventFixture.id}/book`,
        () =>
          HttpResponse.json(
            {
              success: false,
              error: {
                code: "EVENT_ALREADY_STARTED",
                message: "Event has already started",
              },
            },
            { status: 400 }
          )
      )
    );

    await expect(
      bookEvent(eventFixture.id, {
        tickets: 2,
      })
    ).rejects.toMatchObject({
      response: {
        status: 400,
      },
    });
  });

  it("should fetch the authenticated user's bookings", async () => {
    server.use(
      http.get(`${BASE_URL}/bookings/me`, () =>
        HttpResponse.json({
          success: true,
          data: [bookingHistoryFixture],
        })
      )
    );

    expect(await getMyBookings()).toEqual([
      bookingHistoryFixture,
    ]);
  });

  it("should return an empty booking history", async () => {
    server.use(
      http.get(`${BASE_URL}/bookings/me`, () =>
        HttpResponse.json({
          success: true,
          data: [],
        })
      )
    );

    expect(await getMyBookings()).toEqual([]);
  });

  it("should cancel a booking", async () => {
    server.use(
      http.post(
        `${BASE_URL}/bookings/${bookingFixture.id}/cancel`,
        () =>
          HttpResponse.json({
            success: true,
            message: "Booking cancelled successfully",
            data: cancelledBookingFixture,
          })
      )
    );

    expect(
      await cancelBooking(bookingFixture.id)
    ).toEqual(cancelledBookingFixture);
  });

  it("should propagate duplicate cancellation errors", async () => {
    server.use(
      http.post(
        `${BASE_URL}/bookings/${bookingFixture.id}/cancel`,
        () =>
          HttpResponse.json(
            {
              success: false,
              error: {
                code: "BOOKING_ALREADY_CANCELLED",
                message: "Booking is already cancelled",
              },
            },
            { status: 409 }
          )
      )
    );

    await expect(
      cancelBooking(bookingFixture.id)
    ).rejects.toMatchObject({
      response: {
        status: 409,
      },
    });
  });

  it("should propagate cancellation ownership errors", async () => {
    server.use(
      http.post(
        `${BASE_URL}/bookings/${bookingFixture.id}/cancel`,
        () =>
          HttpResponse.json(
            {
              success: false,
              error: {
                code: "FORBIDDEN",
                message: "Insufficient permissions",
              },
            },
            { status: 403 }
          )
      )
    );

    await expect(
      cancelBooking(bookingFixture.id)
    ).rejects.toMatchObject({
      response: {
        status: 403,
      },
    });
  });

  it("should propagate booking network errors", async () => {
    server.use(
      http.post(
        `${BASE_URL}/events/${eventFixture.id}/book`,
        () => HttpResponse.error()
      )
    );

    await expect(
      bookEvent(eventFixture.id, {
        tickets: 2,
      })
    ).rejects.toMatchObject({
      code: "ERR_NETWORK",
    });
  });
});