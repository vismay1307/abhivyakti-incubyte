import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import type { Express, Request } from "express";

import { createApp } from "../../src/app.js";

describe("Express Application Integration", () => {
  let app: Express;

  const clientUrl = "http://localhost:5173";

  beforeAll(() => {
    app = createApp(clientUrl, (testApp) => {
      // Test-only route to verify JSON body parsing.
      // This route is not part of the production application.
      testApp.post("/test/json", (req: Request, res) => {
        res.status(200).json(req.body);
      });
    });
  });

  // 1. Health Endpoint
  describe("Health Endpoint", () => {
    it("should return status 200 for GET /health", async () => {
      const response = await request(app).get("/health");

      expect(response.status).toBe(200);
    });

    it("should return a successful health response", async () => {
      const response = await request(app).get("/health");

      expect(response.body).toEqual({
        success: true,
      });
    });

    it("should return a JSON response", async () => {
      const response = await request(app).get("/health");

      expect(response.headers["content-type"]).toMatch(
        /application\/json/
      );
    });
  });

  // 2. JSON Body Parsing
  describe("JSON Body Parsing", () => {
    it("should correctly parse an incoming JSON request body", async () => {
      const payload = {
        name: "Music Concert",
        tickets: 2,
      };

      const response = await request(app)
        .post("/test/json")
        .set("Content-Type", "application/json")
        .send(payload);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(payload);
    });
  });

  // 3. CORS Configuration
  describe("CORS Configuration", () => {
    it("should allow requests from the configured client URL", async () => {
      const response = await request(app)
        .get("/health")
        .set("Origin", clientUrl);

      expect(
        response.headers["access-control-allow-origin"]
      ).toBe(clientUrl);
    });

    it("should not allow an unconfigured origin", async () => {
      const response = await request(app)
        .get("/health")
        .set("Origin", "https://untrusted.example.com");

      expect(
        response.headers["access-control-allow-origin"]
      ).toBeUndefined();
    });

    it("should handle CORS preflight requests", async () => {
      const response = await request(app)
        .options("/health")
        .set("Origin", clientUrl)
        .set("Access-Control-Request-Method", "GET");

      expect(response.status).toBe(204);

      expect(
        response.headers["access-control-allow-origin"]
      ).toBe(clientUrl);

      expect(
        response.headers["access-control-allow-methods"]
      ).toContain("GET");
    });
  });

  // 4. Unknown Routes
  describe("Unknown Routes", () => {
    it("should return status 404 for an unknown GET route", async () => {
      const response = await request(app)
        .get("/unknown-route");

      expect(response.status).toBe(404);
    });

    it("should return status 404 for an unknown POST route", async () => {
      const response = await request(app)
        .post("/unknown-route");

      expect(response.status).toBe(404);
    });
  });
});
