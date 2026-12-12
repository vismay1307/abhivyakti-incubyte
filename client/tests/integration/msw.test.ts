import {
  describe,
  expect,
  it,
} from "vitest";

import axios from "axios";

import {
  http,
  HttpResponse,
} from "msw";

import { server } from "../mocks/server";

const HEALTH_URL =
  "http://localhost:5000/health";

describe("MSW Integration", () => {
  it("should intercept an API request", async () => {
    const response = await axios.get(
      HEALTH_URL
    );

    expect(response.status).toBe(200);

    expect(response.data).toEqual({
      success: true,
    });
  });

  it("should support custom error responses", async () => {
    server.use(
      http.get(HEALTH_URL, () => {
        return HttpResponse.json(
          {
            success: false,
            error: {
              code: "INTERNAL_SERVER_ERROR",
              message: "Internal server error",
            },
          },
          {
            status: 500,
          }
        );
      })
    );

    await expect(
      axios.get(HEALTH_URL)
    ).rejects.toMatchObject({
      response: {
        status: 500,
        data: {
          success: false,
          error: {
            code: "INTERNAL_SERVER_ERROR",
          },
        },
      },
    });
  });

  it("should restore default handlers between tests", async () => {
    const response = await axios.get(
      HEALTH_URL
    );

    expect(response.status).toBe(200);

    expect(response.data).toEqual({
      success: true,
    });
  });
});