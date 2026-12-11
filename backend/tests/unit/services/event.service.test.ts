import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import { EventService } from "../../../src/services/event.service.js";

import type { Event } from "../../../src/repositories/event.repository.js";

import type { CreateEventInput } from "../../../src/validators/event.validators.js";

describe("Event Service", () => {
  const repository = {
  findByEventCode: vi.fn(),
  createEvent: vi.fn(),
  findUpcomingEvents: vi.fn(),
  findById: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  searchEvents: vi.fn(),
  addSeats: vi.fn(),
};
describe("searchEvents", () => {
  it("should pass search filters to the repository", async () => {
    const filters = {
      name: "Music",
      venue: "Ahmedabad",
      minPrice: 100,
      maxPrice: 500,
    };

    repository.searchEvents.mockResolvedValue([]);

    await service.searchEvents(filters);

    expect(repository.searchEvents).toHaveBeenCalledWith(
      filters
    );
  });

  it("should map search results into API response format", async () => {
    repository.searchEvents.mockResolvedValue([
      databaseEvent,
    ]);

    const result = await service.searchEvents({
      name: "Music",
    });

    expect(result).toEqual([
      {
        id: databaseEvent.id,
        eventCode: databaseEvent.event_code,
        name: databaseEvent.name,
        venue: databaseEvent.venue,
        category: databaseEvent.category,
        eventDate: databaseEvent.event_date.toISOString(),
        ticketPrice: Number(databaseEvent.ticket_price),
        availableSeats: databaseEvent.available_seats,
        createdAt: databaseEvent.created_at.toISOString(),
        updatedAt: databaseEvent.updated_at.toISOString(),
      },
    ]);
  });

  it("should return an empty array when no events match", async () => {
    repository.searchEvents.mockResolvedValue([]);

    expect(
      await service.searchEvents({ name: "Unknown Event" })
    ).toEqual([]);
  });

  it("should support empty filters", async () => {
    repository.searchEvents.mockResolvedValue([]);

    await service.searchEvents({});

    expect(repository.searchEvents).toHaveBeenCalledWith({});
  });

  it("should propagate unexpected repository errors", async () => {
    repository.searchEvents.mockRejectedValue(
      new Error("Database unavailable")
    );

    await expect(
      service.searchEvents({})
    ).rejects.toThrow("Database unavailable");
  });
});
  const service = new EventService(repository);

  const validInput: CreateEventInput = {
    eventCode: "MUSIC2027",
    name: "Music Festival",
    venue: "Ahmedabad",
    category: "Music",
    eventDate: "2099-02-15T18:00:00+05:30",
    ticketPrice: 499.99,
    availableSeats: 100,
  };

  const databaseEvent: Event = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    event_code: "MUSIC2027",
    name: "Music Festival",
    venue: "Ahmedabad",
    category: "Music",
    event_date: new Date("2099-02-15T12:30:00Z"),
    ticket_price: "499.99",
    available_seats: 100,
    created_at: new Date("2026-12-01T10:00:00Z"),
    updated_at: new Date("2026-12-01T10:00:00Z"),
  };

  beforeEach(() => {
    vi.resetAllMocks();

    repository.findByEventCode.mockResolvedValue(null);
    repository.createEvent.mockResolvedValue(databaseEvent);
  });

  describe("createEvent", () => {
    it("should check whether the event code already exists", async () => {
      await service.createEvent(validInput);

      expect(
        repository.findByEventCode
      ).toHaveBeenCalledWith("MUSIC2027");
    });

    it("should create an event using database field names", async () => {
      await service.createEvent(validInput);

      expect(repository.createEvent).toHaveBeenCalledWith({
        event_code: "MUSIC2027",
        name: "Music Festival",
        venue: "Ahmedabad",
        category: "Music",
        event_date: new Date("2099-02-15T12:30:00Z"),
        ticket_price: "499.99",
        available_seats: 100,
      });
    });

    it("should return event details in camelCase format", async () => {
      const result = await service.createEvent(validInput);

      expect(result).toEqual({
        id: databaseEvent.id,
        eventCode: "MUSIC2027",
        name: "Music Festival",
        venue: "Ahmedabad",
        category: "Music",
        eventDate: "2099-02-15T12:30:00.000Z",
        ticketPrice: 499.99,
        availableSeats: 100,
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z",
      });
    });

    it("should reject duplicate event codes", async () => {
      repository.findByEventCode.mockResolvedValue(
        databaseEvent
      );

      await expect(
        service.createEvent(validInput)
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "CONFLICT",
        message: "Event code already exists",
      });

      expect(
        repository.createEvent
      ).not.toHaveBeenCalled();
    });

    it("should handle concurrent duplicate creation", async () => {
      repository.createEvent.mockRejectedValue({
        code: "23505",
      });

      await expect(
        service.createEvent(validInput)
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "CONFLICT",
      });
    });

    it("should handle wrapped PostgreSQL unique violations", async () => {
      repository.createEvent.mockRejectedValue({
        cause: {
          code: "23505",
        },
      });

      await expect(
        service.createEvent(validInput)
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "CONFLICT",
      });
    });

    it("should propagate unexpected database errors", async () => {
      const error = new Error("Database unavailable");

      repository.createEvent.mockRejectedValue(error);

      await expect(
        service.createEvent(validInput)
      ).rejects.toThrow("Database unavailable");
    });

    it("should convert whole-number prices to decimal strings", async () => {
      await service.createEvent({
        ...validInput,
        ticketPrice: 499,
      });

      expect(repository.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          ticket_price: "499.00",
        })
      );
    });

    it("should allow free events", async () => {
      repository.createEvent.mockResolvedValue({
        ...databaseEvent,
        ticket_price: "0.00",
      });

      const result = await service.createEvent({
        ...validInput,
        ticketPrice: 0,
      });

      expect(repository.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          ticket_price: "0.00",
        })
      );

      expect(result.ticketPrice).toBe(0);
    });

    it("should allow events with zero available seats", async () => {
      repository.createEvent.mockResolvedValue({
        ...databaseEvent,
        available_seats: 0,
      });

      const result = await service.createEvent({
        ...validInput,
        availableSeats: 0,
      });

      expect(result.availableSeats).toBe(0);
    });
  }

);describe("getUpcomingEvents", () => {
  it("should retrieve upcoming events from the repository", async () => {
    repository.findUpcomingEvents.mockResolvedValue([]);

    await service.getUpcomingEvents();

    expect(
      repository.findUpcomingEvents
    ).toHaveBeenCalledTimes(1);
  });

  it("should map upcoming events into API response format", async () => {
    repository.findUpcomingEvents.mockResolvedValue([
      databaseEvent,
    ]);

    const result = await service.getUpcomingEvents();

    expect(result).toEqual([
      {
        id: databaseEvent.id,
        eventCode: "MUSIC2027",
        name: "Music Festival",
        venue: "Ahmedabad",
        category: "Music",
        eventDate: "2099-02-15T12:30:00.000Z",
        ticketPrice: 499.99,
        availableSeats: 100,
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z",
      },
    ]);
  });

  it("should return an empty array when no events exist", async () => {
    repository.findUpcomingEvents.mockResolvedValue([]);

    const result = await service.getUpcomingEvents();

    expect(result).toEqual([]);
  });

  it("should include sold-out upcoming events", async () => {
    repository.findUpcomingEvents.mockResolvedValue([
      {
        ...databaseEvent,
        available_seats: 0,
      },
    ]);

    const result = await service.getUpcomingEvents();

    expect(result[0]?.availableSeats).toBe(0);
  });

  it("should propagate unexpected repository errors", async () => {
    repository.findUpcomingEvents.mockRejectedValue(
      new Error("Database unavailable")
    );

    await expect(
      service.getUpcomingEvents()
    ).rejects.toThrow("Database unavailable");
  });
});
describe("updateEvent", () => {
  const id = databaseEvent.id;

  beforeEach(() => {
    repository.findById.mockResolvedValue(databaseEvent);
    repository.findByEventCode.mockResolvedValue(null);
    repository.updateEvent.mockResolvedValue(databaseEvent);
  });

  it("should update event details", async () => {
    repository.updateEvent.mockResolvedValue({
      ...databaseEvent,
      name: "Updated Festival",
    });

    const result = await service.updateEvent(id, {
      name: "Updated Festival",
    });

    expect(result.name).toBe("Updated Festival");

    expect(repository.updateEvent).toHaveBeenCalledWith(
      id,
      { name: "Updated Festival" }
    );
  });

  it("should convert API fields into database fields", async () => {
    await service.updateEvent(id, {
      eventCode: "NEW2027",
      eventDate: "2099-03-01T10:00:00Z",
      ticketPrice: 599,
      availableSeats: 150,
    });

    expect(repository.updateEvent).toHaveBeenCalledWith(id, {
      event_code: "NEW2027",
      event_date: new Date("2099-03-01T10:00:00Z"),
      ticket_price: "599.00",
      available_seats: 150,
    });
  });

  it("should reject updates to a missing event", async () => {
    repository.findById.mockResolvedValue(null);

    await expect(
      service.updateEvent(id, { name: "Updated Event" })
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });

    expect(repository.updateEvent).not.toHaveBeenCalled();
  });

  it("should reject an event code belonging to another event", async () => {
    repository.findByEventCode.mockResolvedValue({
      ...databaseEvent,
      id: "another-event-id",
      event_code: "NEW2027",
    });

    await expect(
      service.updateEvent(id, { eventCode: "NEW2027" })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "CONFLICT",
    });

    expect(repository.updateEvent).not.toHaveBeenCalled();
  });

  it("should allow retaining the same event code", async () => {
    repository.findByEventCode.mockResolvedValue(databaseEvent);

    await expect(
      service.updateEvent(id, {
        eventCode: databaseEvent.event_code,
      })
    ).resolves.toMatchObject({
      eventCode: databaseEvent.event_code,
    });
  });

  it("should handle concurrent duplicate code updates", async () => {
    repository.updateEvent.mockRejectedValue({
      cause: { code: "23505" },
    });

    await expect(
      service.updateEvent(id, { eventCode: "NEW2027" })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "CONFLICT",
    });
  });

  it("should handle an event deleted during update", async () => {
    repository.updateEvent.mockResolvedValue(null);

    await expect(
      service.updateEvent(id, { name: "Updated Event" })
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });
  });

  it("should propagate unexpected database errors", async () => {
    repository.updateEvent.mockRejectedValue(
      new Error("Database unavailable")
    );

    await expect(
      service.updateEvent(id, { name: "Updated Event" })
    ).rejects.toThrow("Database unavailable");
  });
});
describe("deleteEvent", () => {
  const id = databaseEvent.id;

  it("should delete an existing event", async () => {
    repository.deleteEvent.mockResolvedValue(true);

    await expect(
      service.deleteEvent(id)
    ).resolves.toBeUndefined();

    expect(repository.deleteEvent).toHaveBeenCalledWith(id);
  });

  it("should reject deletion of a missing event", async () => {
    repository.deleteEvent.mockResolvedValue(false);

    await expect(
      service.deleteEvent(id)
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
      message: "Event not found",
    });
  });

  it("should propagate unexpected database errors", async () => {
    repository.deleteEvent.mockRejectedValue(
      new Error("Database unavailable")
    );

    await expect(
      service.deleteEvent(id)
    ).rejects.toThrow("Database unavailable");
  });
});
describe("addSeats", () => {
  const id = databaseEvent.id;

  it("should increase available seats", async () => {
    repository.addSeats.mockResolvedValue({
      ...databaseEvent,
      available_seats: 150,
    });

    const result = await service.addSeats(id, {
      seats: 50,
    });

    expect(result.availableSeats).toBe(150);

    expect(repository.addSeats).toHaveBeenCalledWith(
      id,
      50
    );
  });

  it("should add seats to a sold-out event", async () => {
    repository.addSeats.mockResolvedValue({
      ...databaseEvent,
      available_seats: 20,
    });

    const result = await service.addSeats(id, {
      seats: 20,
    });

    expect(result.availableSeats).toBe(20);
  });

  it("should reject seat additions to missing events", async () => {
    repository.addSeats.mockResolvedValue(null);

    await expect(
      service.addSeats(id, { seats: 50 })
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
      message: "Event not found",
    });
  });

  it("should handle PostgreSQL integer overflow", async () => {
    repository.addSeats.mockRejectedValue({
      code: "22003",
    });

    await expect(
      service.addSeats(id, { seats: 50 })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "SEAT_LIMIT_EXCEEDED",
    });
  });

  it("should handle wrapped PostgreSQL overflow errors", async () => {
    repository.addSeats.mockRejectedValue({
      cause: {
        code: "22003",
      },
    });

    await expect(
      service.addSeats(id, { seats: 50 })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "SEAT_LIMIT_EXCEEDED",
    });
  });

  it("should propagate unexpected repository errors", async () => {
    repository.addSeats.mockRejectedValue(
      new Error("Database unavailable")
    );

    await expect(
      service.addSeats(id, { seats: 50 })
    ).rejects.toThrow("Database unavailable");
  });
});
});