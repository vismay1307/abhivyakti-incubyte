import { describe, expect, it } from "vitest";

import {
  AxiosError,
  AxiosHeaders,
} from "axios";

import {
  getHttpStatus,
  getApiErrorMessage,
} from "../../../src/utils/api-error";

function createHttpError(
  status: number,
  message: string
) {
  const config = {
    headers: new AxiosHeaders(),
  };

  return new AxiosError(
    "Request failed",
    "ERR_BAD_REQUEST",
    config,
    undefined,
    {
      status,
      statusText: "Error",
      headers: {},
      config,
      data: {
        success: false,
        error: {
          code: "TEST_ERROR",
          message,
        },
      },
    }
  );
}

describe("getHttpStatus", () => {
  it("should extract HTTP status", () => {
    expect(
      getHttpStatus(
        createHttpError(401, "Unauthorized")
      )
    ).toBe(401);
  });

  it.each([
    null,
    undefined,
    "error",
    {},
    new Error("Unknown"),
    { response: null },
    { response: { status: "401" } },
  ])(
    "should safely handle errors without numeric HTTP status",
    (error) => {
      expect(
        getHttpStatus(error)
      ).toBeUndefined();
    }
  );
});

describe("getApiErrorMessage", () => {
  it("should extract a backend validation message", () => {
    expect(
      getApiErrorMessage(
        createHttpError(
          409,
          "Email already registered"
        )
      )
    ).toBe("Email already registered");
  });

  it("should hide internal server error details", () => {
    expect(
      getApiErrorMessage(
        createHttpError(
          500,
          "Database connection credentials"
        )
      )
    ).toBe(
      "The server is temporarily unavailable. Please try again."
    );
  });

  it("should handle network failures", () => {
    expect(
      getApiErrorMessage(
        new AxiosError(
          "Network Error",
          "ERR_NETWORK"
        )
      )
    ).toBe(
      "Unable to connect to the server. Please try again."
    );
  });

  it("should handle request timeout", () => {
    expect(
      getApiErrorMessage(
        new AxiosError(
          "Timeout",
          "ECONNABORTED"
        )
      )
    ).toBe(
      "The request timed out. Please try again."
    );
  });

  it("should use a safe fallback for unknown errors", () => {
    expect(
      getApiErrorMessage(
        new Error("Sensitive information"),
        "Unable to sign in"
      )
    ).toBe("Unable to sign in");
  });

  it("should use fallback for empty backend messages", () => {
    expect(
      getApiErrorMessage(
        createHttpError(400, "   "),
        "Invalid request"
      )
    ).toBe("Invalid request");
  });
});