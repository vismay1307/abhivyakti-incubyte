import { describe, expect, it } from "vitest";

import {
  createApiClient,
  apiClient,
} from "../../../src/api/client";

describe("Axios API Client", () => {
  const baseURL = "http://localhost:5000/api";

  it("should configure the provided base URL", () => {
    const client = createApiClient(baseURL);

    expect(client.defaults.baseURL).toBe(baseURL);
  });

  it("should configure a request timeout", () => {
    const client = createApiClient(baseURL);

    expect(client.defaults.timeout).toBe(10000);
  });

  it("should accept JSON responses", () => {
    const client = createApiClient(baseURL);

    expect(
      client.defaults.headers.common.Accept
    ).toBe("application/json");
  });

  it("should configure JSON content type", () => {
    const client = createApiClient(baseURL);

    expect(
      client.defaults.headers.common["Content-Type"]
    ).toBe("application/json");
  });

  it("should not send cross-origin credentials by default", () => {
    const client = createApiClient(baseURL);

    expect(
      client.defaults.withCredentials
    ).toBe(false);
  });

  it("should create independent Axios instances", () => {
    const firstClient = createApiClient(baseURL);

    const secondClient = createApiClient(
      "https://api.example.com/api"
    );

    expect(firstClient).not.toBe(secondClient);

    expect(firstClient.defaults.baseURL).toBe(
      baseURL
    );

    expect(secondClient.defaults.baseURL).toBe(
      "https://api.example.com/api"
    );
  });

  it("should export a client configured using environment variables", () => {
    expect(apiClient.defaults.baseURL).toBe(
      baseURL
    );
  });
}); 