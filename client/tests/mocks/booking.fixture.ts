import { eventFixture } from "./event.fixture";

export const bookingFixture = {
  id: "33333333-3333-4333-8333-333333333333",
  userId: "user-123",
  eventId: eventFixture.id,
  tickets: 2,
  totalPrice: "998.00",
  status: "confirmed" as const,
  bookingDate: "2026-12-12T10:00:00.000Z",
  cancelledAt: null,
  updatedAt: "2026-12-12T10:00:00.000Z",
};

export const bookingHistoryFixture = {
  ...bookingFixture,
  event: {
    id: eventFixture.id,
    name: eventFixture.name,
    venue: eventFixture.venue,
    category: eventFixture.category,
    eventDate: eventFixture.eventDate,
  },
};

export const cancelledBookingFixture = {
  ...bookingFixture,
  status: "cancelled" as const,
  cancelledAt: "2026-12-12T11:00:00.000Z",
};