import { describe, expect, it } from "vitest";

import {
  eventQueryKeys,
} from "../../../src/api/event-query-keys";

describe("Event Query Keys", () => {
  it("should define the root events key", () => {
    expect(eventQueryKeys.all).toEqual(["events"]);
  });

  it("should define the upcoming events key", () => {
    expect(eventQueryKeys.upcoming()).toEqual([
      "events",
      "upcoming",
    ]);
  });

  it("should include filters in search query keys", () => {
    const filters = {
      name: "Music",
      category: "Concert",
    };

    expect(eventQueryKeys.search(filters)).toEqual([
      "events",
      "search",
      filters,
    ]);
  });

  it("should generate different keys for different searches", () => {
    expect(
      eventQueryKeys.search({ name: "Music" })
    ).not.toEqual(
      eventQueryKeys.search({ name: "Dance" })
    );
  });
});