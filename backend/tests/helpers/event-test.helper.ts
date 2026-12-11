import {
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";

import { like } from "drizzle-orm";

import { createApp } from "../../src/app.js";
import { env } from "../../src/config/index.js";

import {
  createDatabase,
  closeDatabase,
} from "../../src/db/index.js";

import { events } from "../../src/db/schema/events.js";

import {
  EventRepository,
  type CreateEventData,
} from "../../src/repositories/event.repository.js";

import { generateToken } from "../../src/utils/jwt.js";

export const setupEventTests = (prefix: string) => {
  let database: ReturnType<typeof createDatabase>;
  let app: ReturnType<typeof createApp>;
  let repository: EventRepository;

  const adminToken = generateToken({
    userId: "550e8400-e29b-41d4-a716-446655440000",
    role: "admin",
  });

  const customerToken = generateToken({
    userId: "550e8400-e29b-41d4-a716-446655440001",
    role: "customer",
  });

  beforeAll(() => {
    if (env.NODE_ENV !== "test") {
      throw new Error("Test environment required");
    }

    if (!env.TEST_DATABASE_URL) {
      throw new Error("TEST_DATABASE_URL is required");
    }

    if (env.TEST_DATABASE_URL === env.DATABASE_URL) {
      throw new Error("Test database must be isolated");
    }

    database = createDatabase(env.TEST_DATABASE_URL);

    repository = new EventRepository(database.db);

    app = createApp(
      env.CLIENT_URL,
      undefined,
      database.db
    );
  });

  const cleanup = async () => {
    await database.db
      .delete(events)
      .where(like(events.event_code, `${prefix}-%`));
  };

  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    if (!database) return;

    try {
      await cleanup();
    } finally {
      await closeDatabase(database.pool);
    }
  });

  const createTestEvent = async (
    overrides: Partial<CreateEventData> = {}
  ) => {
    return repository.createEvent({
      event_code: `${prefix}-MUSIC`,
      name: "Music Festival",
      venue: "Ahmedabad",
      category: "Music",
      event_date: new Date("2099-06-15T12:00:00Z"),
      ticket_price: "499.99",
      available_seats: 100,
      ...overrides,
    });
  };

  return {
    get app() {
      return app;
    },

    get repository() {
      return repository;
    },

    adminToken,
    customerToken,
    createTestEvent,
  };
};