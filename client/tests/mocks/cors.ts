import { http, HttpResponse } from "msw";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",

  "Access-Control-Allow-Methods":
    "GET, POST, PUT, PATCH, DELETE, OPTIONS",

  "Access-Control-Allow-Headers":
    "Authorization, Content-Type, Accept",
};

export function mockCorsPreflight(url: string) {
  return http.options(url, () => {
    return new HttpResponse(null, {
      status: 204,
      headers: corsHeaders,
    });
  });
}