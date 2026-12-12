import type { RequestHandler } from "express";

type RateLimitWindow = {
  count: number;
  resetAt: number;
};

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_TRACKED_CLIENTS = 10_000;

export const createForgotPasswordRateLimit = (): RequestHandler => {
  const clients = new Map<string, RateLimitWindow>();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip ?? req.socket.remoteAddress ?? "unknown";
    let window = clients.get(key);

    if (!window || window.resetAt <= now) {
      if (clients.size >= MAX_TRACKED_CLIENTS) {
        for (const [clientKey, clientWindow] of clients) {
          if (clientWindow.resetAt <= now) clients.delete(clientKey);
        }
        if (clients.size >= MAX_TRACKED_CLIENTS) {
          const oldestKey = clients.keys().next().value;
          if (oldestKey !== undefined) clients.delete(oldestKey);
        }
      }

      window = { count: 0, resetAt: now + WINDOW_MS };
      clients.set(key, window);
    }

    if (window.count >= MAX_REQUESTS) {
      res.status(429).json({
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: "Too many password reset requests. Please try again later.",
        },
      });
      return;
    }

    window.count += 1;
    next();
  };
};
