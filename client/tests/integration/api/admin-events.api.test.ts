import {
  describe,
  expect,
  it,
} from "vitest";

import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";
import { env } from "../../../src/config/env";

import { eventFixture } from "../../mocks/event.fixture";

import {
  createEvent,
  updateEvent,
  deleteEvent,
  addEventSeats,
} from "../../../src/api/admin-events.api";

const BASE_URL = `${env.VITE_API_URL}/events`;

const eventInput = {
  eventCode: "MUSIC001",
  name: "Music Festival",
  venue: "Ahmedabad",
  category: "Concert",
  eventDate: "2099-01-15T12:00:00.000Z",
  ticketPrice: 499,
  availableSeats: 100,
};

describe("Admin Events API", () => {
  it("should create an event with the correct payload", async () => {
    server.use(
      http.post(BASE_URL, async ({ request }) => {
        expect(await request.json()).toEqual(eventInput);

        return HttpResponse.json(
          {
            success: true,
            message: "Event created successfully",
            data: eventFixture,
          },
          { status: 201 }
        );
      })
    );

    expect(await createEvent(eventInput)).toEqual(
      eventFixture
    );
  });

  it("should expose duplicate event code errors", async () => {
    server.use(
      http.post(BASE_URL, () =>
        HttpResponse.json(
          {
            success: false,
            error: {
              code: "DUPLICATE_EVENT_CODE",
              message: "Event code already exists",
            },
          },
          { status: 409 }
        )
      )
    );

    await expect(
      createEvent(eventInput)
    ).rejects.toMatchObject({
      response: { status: 409 },
    });
  });

  it("should update an existing event", async () => {
    const updatedEvent = {
      ...eventFixture,
      name: "Updated Festival",
    };

    server.use(
      http.put(
        `${BASE_URL}/${eventFixture.id}`,
        async ({ request }) => {
          expect(await request.json()).toEqual({
            name: "Updated Festival",
          });

          return HttpResponse.json({
            success: true,
            data: updatedEvent,
          });
        }
      )
    );

    expect(
      await updateEvent(eventFixture.id, {
        name: "Updated Festival",
      })
    ).toEqual(updatedEvent);
  });

  it("should expose event not found errors", async () => {
    server.use(
      http.put(`${BASE_URL}/${eventFixture.id}`, () =>
        HttpResponse.json(
          { success: false },
          { status: 404 }
        )
      )
    );

    await expect(
      updateEvent(eventFixture.id, {
        name: "Updated Festival",
      })
    ).rejects.toMatchObject({
      response: { status: 404 },
    });
  });

  it("should delete an event", async () => {
    server.use(
      http.delete(`${BASE_URL}/${eventFixture.id}`, () =>
        HttpResponse.json({
          success: true,
          message: "Event deleted successfully",
        })
      )
    );

    await expect(
      deleteEvent(eventFixture.id)
    ).resolves.toBeUndefined();
  });

  it("should reject deletion when an event has bookings", async () => {
    server.use(
      http.delete(`${BASE_URL}/${eventFixture.id}`, () =>
        HttpResponse.json(
          {
            success: false,
            error: {
              code: "EVENT_HAS_BOOKINGS",
              message: "Event has existing bookings",
            },
          },
          { status: 409 }
        )
      )
    );

    await expect(
      deleteEvent(eventFixture.id)
    ).rejects.toMatchObject({
      response: { status: 409 },
    });
  });

  it("should add seats with the correct payload", async () => {
    const updatedEvent = {
      ...eventFixture,
      availableSeats: 150,
    };

    server.use(
      http.post(
        `${BASE_URL}/${eventFixture.id}/add-seats`,
        async ({ request }) => {
          expect(await request.json()).toEqual({
            seats: 50,
          });

          return HttpResponse.json({
            success: true,
            data: updatedEvent,
          });
        }
      )
    );

    expect(
      await addEventSeats(eventFixture.id, {
        seats: 50,
      })
    ).toEqual(updatedEvent);
  });

  it("should expose inventory overflow errors", async () => {
    server.use(
      http.post(
        `${BASE_URL}/${eventFixture.id}/add-seats`,
        () =>
          HttpResponse.json(
            { success: false },
            { status: 409 }
          )
      )
    );

    await expect(
      addEventSeats(eventFixture.id, {
        seats: 2147483647,
      })
    ).rejects.toMatchObject({
      response: { status: 409 },
    });
  });

  it("should expose forbidden errors for non-admin users", async () => {
    server.use(
      http.post(BASE_URL, () =>
        HttpResponse.json(
          { success: false },
          { status: 403 }
        )
      )
    );

    await expect(
      createEvent(eventInput)
    ).rejects.toMatchObject({
      response: { status: 403 },
    });
  });

  it("should expose network failures", async () => {
    server.use(
      http.post(BASE_URL, () => HttpResponse.error())
    );

    await expect(
      createEvent(eventInput)
    ).rejects.toThrow();
  });
});