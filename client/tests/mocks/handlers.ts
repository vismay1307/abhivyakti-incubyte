import { http, HttpResponse } from "msw";

export const handlers = [
  http.get(
    "http://localhost:5000/health",
    () => {
      return HttpResponse.json({
        success: true,
      });
    }
  ),
];