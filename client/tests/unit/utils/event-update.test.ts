import { describe, expect, it } from "vitest";

import { getEventChanges } from "../../../src/utils/event-update";
import { toEventFormValues } from "../../../src/schemas/admin-event.schema";
import { eventFixture } from "../../mocks/event.fixture";

const initialValues = toEventFormValues(eventFixture);

describe("Event Update Payload", () => {
  it("should return an empty payload when nothing changed", () => {
    expect(
      getEventChanges(initialValues, initialValues)
    ).toEqual({});
  });

  it("should include only changed fields", () => {
    expect(
      getEventChanges(initialValues, {
        ...initialValues,
        name: "Updated Festival",
      })
    ).toEqual({
      name: "Updated Festival",
    });
  });

  it("should not overwrite unchanged inventory", () => {
    const changes = getEventChanges(initialValues, {
      ...initialValues,
      venue: "Gandhinagar",
    });

    expect(changes).not.toHaveProperty("availableSeats");
  });

  it("should include intentionally modified inventory", () => {
    expect(
      getEventChanges(initialValues, {
        ...initialValues,
        availableSeats: 150,
      })
    ).toEqual({
      availableSeats: 150,
    });
  });

  it("should preserve zero values", () => {
    expect(
      getEventChanges(initialValues, {
        ...initialValues,
        availableSeats: 0,
        ticketPrice: 0,
      })
    ).toEqual({
      availableSeats: 0,
      ticketPrice: 0,
    });
  });

  it("should normalize values before comparing", () => {
    expect(
      getEventChanges(initialValues, {
        ...initialValues,
        eventCode: " music001 ",
        name: " Music Festival ",
      })
    ).toEqual({});
  });

  it("should convert modified dates to UTC", () => {
    expect(
      getEventChanges(initialValues, {
        ...initialValues,
        eventDate: "2099-01-16T17:30",
      })
    ).toEqual({
      eventDate: "2099-01-16T12:00:00.000Z",
    });
  });
});