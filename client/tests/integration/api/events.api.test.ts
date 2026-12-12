import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { server } from "../../mocks/server";
import { env } from "../../../src/config/env";

import {
  getEvents,
  searchEvents,
} from "../../../src/api/events.api";

import { eventFixture } from "../../mocks/event.fixture";

const BASE_URL = env.VITE_API_URL;

describe("Events API", () => {
  it("should fetch upcoming events", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json({
          success: true,
          data: [eventFixture],
        })
      )
    );

    const events = await getEvents();

    expect(events).toEqual([eventFixture]);
  });

  it("should return an empty array when no events exist", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json({
          success: true,
          data: [],
        })
      )
    );

    expect(await getEvents()).toEqual([]);
  });

  it("should send search filters to the backend", async () => {
    server.use(
      http.get(
        `${BASE_URL}/events/search`,
        ({ request }) => {
          const url = new URL(request.url);

          return HttpResponse.json({
            success: true,
            data: [
              {
                ...eventFixture,
                name: url.searchParams.get("name"),
                venue: url.searchParams.get("venue"),
                category: url.searchParams.get("category"),
              },
            ],
          });
        }
      )
    );

    const events = await searchEvents({
      name: "Music",
      venue: "Ahmedabad",
      category: "Concert",
    });

    expect(events[0]).toMatchObject({
      name: "Music",
      venue: "Ahmedabad",
      category: "Concert",
    });
  });

  it("should send date and price filters including zero", async () => {
    server.use(
      http.get(
        `${BASE_URL}/events/search`,
        ({ request }) => {
          const params = new URL(request.url).searchParams;

          expect(params.get("startDate")).toBe("2027-01-01");
          expect(params.get("endDate")).toBe("2027-01-31");
          expect(params.get("minPrice")).toBe("0");
          expect(params.get("maxPrice")).toBe("1000");

          return HttpResponse.json({
            success: true,
            data: [],
          });
        }
      )
    );

    await searchEvents({
      startDate: "2027-01-01",
      endDate: "2027-01-31",
      minPrice: 0,
      maxPrice: 1000,
    });
  });

  it("should trim search values and omit empty filters", async () => {
    server.use(
      http.get(
        `${BASE_URL}/events/search`,
        ({ request }) => {
          const params = new URL(request.url).searchParams;

          expect(params.get("name")).toBe("Music");
          expect(params.has("venue")).toBe(false);
          expect(params.has("category")).toBe(false);

          return HttpResponse.json({
            success: true,
            data: [],
          });
        }
      )
    );

    await searchEvents({
      name: "  Music  ",
      venue: "",
      category: "   ",
    });
  });

  it("should return an empty array when no search results exist", async () => {
    server.use(
      http.get(`${BASE_URL}/events/search`, () =>
        HttpResponse.json({
          success: true,
          data: [],
        })
      )
    );

    expect(
      await searchEvents({ name: "Unknown Event" })
    ).toEqual([]);
  });

  it("should propagate server errors", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.json(
          {
            success: false,
            error: {
              code: "INTERNAL_SERVER_ERROR",
              message: "Internal server error",
            },
          },
          { status: 500 }
        )
      )
    );

    await expect(getEvents()).rejects.toMatchObject({
      response: {
        status: 500,
      },
    });
  });

  it("should propagate invalid search filter errors", async () => {
    server.use(
      http.get(`${BASE_URL}/events/search`, () =>
        HttpResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Validation failed",
            },
          },
          { status: 400 }
        )
      )
    );

    await expect(
      searchEvents({
        minPrice: 1000,
        maxPrice: 100,
      })
    ).rejects.toMatchObject({
      response: {
        status: 400,
      },
    });
  });

  it("should propagate network errors", async () => {
    server.use(
      http.get(`${BASE_URL}/events`, () =>
        HttpResponse.error()
      )
    );

    await expect(getEvents()).rejects.toMatchObject({
      code: "ERR_NETWORK",
    });
  });
});