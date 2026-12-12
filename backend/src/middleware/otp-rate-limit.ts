import type { RequestHandler } from "express";
import type { z } from "zod";

type WindowState = { count: number; resetAt: number };
const WINDOW_MS = 15 * 60_000;
const MAX_REQUESTS = 5;

export const createOtpRateLimit = (schema?: z.ZodType): RequestHandler => {
  const windows = new Map<string, WindowState>();
  return (req, res, next) => {
    if (schema && !schema.safeParse(req.body).success) { next(); return; }
    const identity = String(req.body?.email ?? req.body?.challengeId ?? "").trim().toLowerCase();
    const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
    const key = `${ip}:${identity}`;
    const now = Date.now();
    const getWindow = (bucketKey: string) => {
      let window = windows.get(bucketKey);
      if (!window || window.resetAt <= now) {
        if (windows.size > 10_000) for (const [entry, value] of windows) if (value.resetAt <= now) windows.delete(entry);
        window = { count: 0, resetAt: now + WINDOW_MS };
        windows.set(bucketKey, window);
      }
      return window;
    };
    const perAccount = getWindow(key);
    const perIp = getWindow(`ip:${ip}`);
    if (perAccount.count >= MAX_REQUESTS || perIp.count >= MAX_REQUESTS) {
      res.status(429).json({ success: false, error: { code: "RATE_LIMITED", message: "Too many requests. Please try again later." } });
      return;
    }
    perAccount.count += 1;
    perIp.count += 1;
    next();
  };
};
