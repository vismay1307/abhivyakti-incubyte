import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import request from "supertest";
import { createHash } from "node:crypto";
import { eq, like } from "drizzle-orm";

const { sendPasswordResetEmailMock } = vi.hoisted(() => ({
  sendPasswordResetEmailMock: vi.fn(),
}));

vi.mock("../../../src/services/email.service.js", () => ({
  EmailService: class {
    sendPasswordResetEmail = sendPasswordResetEmailMock;
  },
}));

import { createApp } from "../../../src/app.js";
import { env } from "../../../src/config/index.js";
import { createDatabase, closeDatabase } from "../../../src/db/index.js";
import { passwordResetTokens } from "../../../src/db/schema/password-reset-tokens.js";
import { users } from "../../../src/db/schema/users.js";

const endpoint = "/api/auth/forgot-password";
const emailPrefix = "forgot-password-test-";

type SentResetEmail = {
  to: string;
  resetUrl: string;
  expiresInMinutes: number;
};

describe("POST /api/auth/forgot-password", () => {
  let database: ReturnType<typeof createDatabase>;
  let app: ReturnType<typeof createApp>;
  let registeredEmail: string;
  let forwardedIp: string;
  let testNumber = 0;

  const cleanup = async () => {
    await database.db
      .delete(users)
      .where(like(users.email, `${emailPrefix}%@example.com`));
  };

  const forgotPassword = (email: string) => request(app)
    .post(endpoint)
    .set("X-Forwarded-For", forwardedIp)
    .send({ email });

  const lastEmail = (): SentResetEmail => {
    const [email] = sendPasswordResetEmailMock.mock.calls.at(-1) ?? [];
    if (!email) throw new Error("Password reset email was not requested");
    return email as SentResetEmail;
  };

  beforeAll(() => {
    if (
      env.NODE_ENV !== "test" ||
      !env.TEST_DATABASE_URL ||
      env.TEST_DATABASE_URL === env.DATABASE_URL
    ) {
      throw new Error("Isolated test database required");
    }
    database = createDatabase(env.TEST_DATABASE_URL);
  });

  beforeEach(async () => {
    await cleanup();
    sendPasswordResetEmailMock.mockReset().mockResolvedValue(undefined);

    testNumber += 1;
    registeredEmail = `${emailPrefix}${Date.now()}-${testNumber}@example.com`;
    forwardedIp = `203.0.113.${(testNumber % 200) + 1}`;

    await database.db.insert(users).values({
      full_name: "Forgot Password Customer",
      email: registeredEmail,
      password_hash: "existing-test-password-hash",
      role: "customer",
    });

    app = createApp(env.CLIENT_URL, undefined, database.db);
    // Give each test a distinct client IP while allowing the API limiter to
    // use the forwarded address supplied by this Supertest client.
    app.set("trust proxy", true);
  });

  afterAll(async () => {
    if (!database) return;
    try {
      await cleanup();
    } finally {
      await closeDatabase(database.pool);
    }
  });

  it("returns the same generic success response for registered and unknown emails", async () => {
    const registered = await forgotPassword(registeredEmail);
    const unknown = await forgotPassword("unknown-forgot-password@example.com");

    expect(registered.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(registered.body).toEqual(unknown.body);
    expect(registered.body.success).toBe(true);
    expect(JSON.stringify(registered.body)).not.toContain(registeredEmail);
    expect(sendPasswordResetEmailMock).toHaveBeenCalledOnce();
  });

  it("rejects invalid email addresses without sending email", async () => {
    const response = await forgotPassword("not-an-email");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(sendPasswordResetEmailMock).not.toHaveBeenCalled();
  });

  it("normalizes email before looking up the account and sending the reset email", async () => {
    const response = await forgotPassword(`  ${registeredEmail.toUpperCase()}  `);

    expect(response.status).toBe(200);
    expect(lastEmail().to).toBe(registeredEmail);
  });

  it("stores only a SHA-256 token hash and emails a secure reset link", async () => {
    const response = await forgotPassword(registeredEmail);
    const sentEmail = lastEmail();
    const resetUrl = new URL(sentEmail.resetUrl);
    const rawToken = resetUrl.searchParams.get("token");

    expect(response.status).toBe(200);
    expect(rawToken).toBeTruthy();
    expect(rawToken).toMatch(/^[A-Za-z0-9_-]{32,}$/);
    expect(resetUrl.origin).toBe(new URL(env.CLIENT_URL).origin);
    expect(resetUrl.pathname).toBe(
      `${new URL(env.CLIENT_URL).pathname.replace(/\/$/, "")}/reset-password`
    );
    expect(sentEmail.expiresInMinutes).toBe(15);

    const [storedToken] = await database.db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.user_id,
        (await database.db.select({ id: users.id })
          .from(users)
          .where(eq(users.email, registeredEmail)))[0]!.id
      ));

    expect(storedToken).toBeDefined();
    expect(storedToken?.token_hash).toBe(
      createHash("sha256").update(rawToken!).digest("hex")
    );
    expect(storedToken?.token_hash).not.toContain(rawToken!);
    if (!storedToken) throw new Error("Reset token was not stored");
    const lifetimeMs = storedToken.expires_at.getTime() - storedToken.created_at.getTime();
    expect(lifetimeMs).toBeGreaterThanOrEqual(14 * 60 * 1000);
    expect(lifetimeMs).toBeLessThanOrEqual(16 * 60 * 1000);
  });

  it("invalidates earlier reset tokens when issuing a new link", async () => {
    await forgotPassword(registeredEmail);
    const firstRawToken = new URL(lastEmail().resetUrl).searchParams.get("token");
    await forgotPassword(registeredEmail);
    const secondRawToken = new URL(lastEmail().resetUrl).searchParams.get("token");

    const [user] = await database.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, registeredEmail));
    const activeTokens = await database.db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.user_id, user!.id));
    const unusedTokens = activeTokens.filter((token) => token.used_at === null);

    expect(firstRawToken).toBeTruthy();
    expect(secondRawToken).toBeTruthy();
    expect(secondRawToken).not.toBe(firstRawToken);
    expect(unusedTokens).toHaveLength(1);
    expect(unusedTokens[0]?.token_hash).toBe(
      createHash("sha256").update(secondRawToken!).digest("hex")
    );
  });

  it("returns the generic success response when SMTP delivery fails", async () => {
    const baseline = await forgotPassword("unknown-smtp-failure@example.com");
    sendPasswordResetEmailMock.mockRejectedValueOnce(new Error("SMTP unavailable"));

    const failedDelivery = await forgotPassword(registeredEmail);

    expect(failedDelivery.status).toBe(baseline.status);
    expect(failedDelivery.body).toEqual(baseline.body);
    expect(JSON.stringify(failedDelivery.body)).not.toContain("SMTP unavailable");
  });

  it("rate-limits repeated reset requests", async () => {
    const responses = [];
    for (let attempt = 0; attempt < 10; attempt += 1) {
      responses.push(await forgotPassword(registeredEmail));
    }

    expect(responses.some((response) => response.status === 429)).toBe(true);
    expect(sendPasswordResetEmailMock.mock.calls.length).toBeLessThan(10);
  });
});
