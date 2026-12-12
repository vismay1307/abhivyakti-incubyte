import { describe, expect, it } from "vitest";

import {
  getLoginRedirect,
} from "../../../src/utils/auth-redirect";

describe("Authentication Redirect", () => {
  it("should redirect customers to events by default", () => {
    expect(
      getLoginRedirect(undefined, "customer")
    ).toBe("/events");
  });

  it("should redirect admins to dashboard by default", () => {
    expect(
      getLoginRedirect(undefined, "admin")
    ).toBe("/admin");
  });

  it("should preserve an allowed customer destination", () => {
    expect(
      getLoginRedirect(
        {
          from: {
            pathname: "/my-bookings",
          },
        },
        "customer"
      )
    ).toBe("/my-bookings");
  });

  it("should preserve query parameters and hash", () => {
    expect(
      getLoginRedirect(
        {
          from: {
            pathname: "/events",
            search: "?category=music",
            hash: "#results",
          },
        },
        "customer"
      )
    ).toBe("/events?category=music#results");
  });

  it("should reject admin destinations for customers", () => {
    expect(
      getLoginRedirect(
        {
          from: {
            pathname: "/admin/events/create",
          },
        },
        "customer"
      )
    ).toBe("/events");
  });

  it("should allow admin edit routes for admins", () => {
    expect(
      getLoginRedirect(
        {
          from: {
            pathname: "/admin/events/event-123/edit",
          },
        },
        "admin"
      )
    ).toBe("/admin/events/event-123/edit");
  });

  it.each([
    "https://malicious.example.com",
    "//malicious.example.com",
    "/login",
    "/register",
    "/unknown",
    "/admin/../events",
    "/events/../../admin",
    "/\\malicious.example.com",
  ])(
    "should reject unsafe or unknown destination %s",
    (pathname) => {
      expect(
        getLoginRedirect(
          { from: { pathname } },
          "customer"
        )
      ).toBe("/events");
    }
  );

  it.each([
    null,
    123,
    "invalid-state",
    {},
    { from: null },
    { from: { pathname: 123 } },
  ])(
    "should safely handle malformed navigation state",
    (state) => {
      expect(
        getLoginRedirect(state, "customer")
      ).toBe("/events");
    }
  );
});