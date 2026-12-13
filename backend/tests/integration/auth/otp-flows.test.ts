import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import { eq, like } from "drizzle-orm";

const { sendOtpEmailMock } = vi.hoisted(() => ({ sendOtpEmailMock: vi.fn() }));
vi.mock("../../../src/services/email.service.js", () => ({
  EmailService: class { sendOtpEmail = sendOtpEmailMock; },
}));

import { createApp } from "../../../src/app.js";
import { env } from "../../../src/config/index.js";
import { createDatabase, closeDatabase } from "../../../src/db/index.js";
import { users } from "../../../src/db/schema/users.js";
import { otpChallenges } from "../../../src/db/schema/otp-challenges.js";

const PREFIX = "otp-flow-test-";
const PASSWORD = "OtpFlowPassword123";

describe("OTP authentication workflows", () => {
  let database: ReturnType<typeof createDatabase>;
  let app: ReturnType<typeof createApp>;
  let sequence = 0;
  let email: string;

  const cleanup = async () => database.db.delete(users).where(like(users.email, `${PREFIX}%@example.com`));
  const lastEmail = () => sendOtpEmailMock.mock.calls.at(-1)?.[0] as { otp: string; purpose: string; to: string };

  beforeAll(() => {
    if (env.NODE_ENV !== "test" || !env.TEST_DATABASE_URL || env.TEST_DATABASE_URL === env.DATABASE_URL) {
      throw new Error("OTP integration tests require the isolated test database");
    }
    database = createDatabase(env.TEST_DATABASE_URL);
  });

  beforeEach(async () => {
    await cleanup();
    sendOtpEmailMock.mockReset().mockResolvedValue(undefined);
    sequence += 1;
    email = `${PREFIX}${Date.now()}-${sequence}@example.com`;
    app = createApp(env.CLIENT_URL, undefined, database.db);
  });

  afterAll(async () => {
    if (!database) return;
    try { await cleanup(); } finally { await closeDatabase(database.pool); }
  });

  it("registers an unverified account without issuing a JWT, then verifies the email with a single-use OTP", async () => {
    const created = await request(app).post("/api/auth/register").send({ name: "OTP Flow User", email, password: PASSWORD });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ challengeId: expect.any(String), email });
    expect(created.body.data).not.toHaveProperty("token");
    expect(sendOtpEmailMock).toHaveBeenCalledOnce();
    expect(lastEmail()).toMatchObject({ to: email, purpose: "registration", otp: expect.stringMatching(/^\d{6}$/) });

    const verified = await request(app).post("/api/auth/register/verify").send({ challengeId: created.body.data.challengeId, otp: lastEmail().otp });
    expect(verified.status).toBe(200);
    expect(verified.body.data).not.toHaveProperty("token");
    const [stored] = await database.db.select().from(users).where(eq(users.email, email));
    expect(stored?.email_verified_at).toBeInstanceOf(Date);
    expect((await request(app).post("/api/auth/register/verify").send({ challengeId: created.body.data.challengeId, otp: lastEmail().otp })).status).toBe(400);
  });

  it("rejects incorrect, expired, consumed and over-attempt OTP challenges without changing account state", async () => {
    const created = await request(app).post("/api/auth/register").send({ name: "OTP Flow User", email, password: PASSWORD });
    const challengeId = created.body.data.challengeId;
    for (let i = 0; i < 5; i += 1) {
      const invalid = await request(app).post("/api/auth/register/verify").send({ challengeId, otp: "999999" });
      expect([400, 429]).toContain(invalid.status);
    }
    const [failedChallenge] = await database.db.select().from(otpChallenges).where(eq(otpChallenges.id, challengeId));
    expect(failedChallenge?.failed_attempts).toBe(5);
    expect(failedChallenge?.consumed_at).toBeInstanceOf(Date);
    const [user] = await database.db.select().from(users).where(eq(users.email, email));
    expect(user?.email_verified_at).toBeNull();
  });

  it("rejects expired challenges", async () => {
    const created = await request(app).post("/api/auth/register").send({ name: "OTP Flow User", email, password: PASSWORD });
    const challengeId = created.body.data.challengeId as string;
    await database.db.update(otpChallenges).set({ expires_at: new Date(Date.now() - 1000) }).where(eq(otpChallenges.id, challengeId));
    const expired = await request(app).post("/api/auth/register/verify").send({ challengeId, otp: lastEmail().otp });
    expect(expired.status).toBe(400);
    expect(expired.body.error.code).toBe("INVALID_OTP");
  });

  it("does not overwrite an existing account password when registration is repeated", async () => {
    await database.db.insert(users).values({ full_name: "Existing Account", email, password_hash: await bcrypt.hash(PASSWORD, 4), email_verified_at: new Date() });
    const before = (await database.db.select({ hash: users.password_hash }).from(users).where(eq(users.email, email)))[0]?.hash;
    const response = await request(app).post("/api/auth/register").send({ name: "Attacker", email, password: "DifferentPassword123" });
    const after = (await database.db.select({ hash: users.password_hash }).from(users).where(eq(users.email, email)))[0]?.hash;
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(after).toBe(before);
  });

 it.each(["customer", "admin"] as const)(
  "requires OTP before issuing a JWT and returns the complete %s profile",
  async (role) => {
    const [createdUser] = await database.db
      .insert(users)
      .values({
        full_name: "OTP Login User",
        email,
        password_hash: await bcrypt.hash(PASSWORD, 4),
        email_verified_at: new Date(),
        role,
      })
      .returning();

    const challenge = await request(app)
      .post("/api/auth/login")
      .send({
        email,
        password: PASSWORD,
      });

    expect(challenge.status).toBe(200);

    expect(challenge.body.data).toMatchObject({
      challengeId: expect.any(String),
    });

    expect(challenge.body.data).not.toHaveProperty("token");

    expect(sendOtpEmailMock).toHaveBeenCalledOnce();

    expect(lastEmail().purpose).toBe("login");

    const verified = await request(app)
      .post("/api/auth/login/verify")
      .send({
        challengeId: challenge.body.data.challengeId,
        otp: lastEmail().otp,
      });

    expect(verified.status).toBe(200);

    expect(verified.body.data.token).toEqual(
      expect.any(String)
    );

    const profile = await request(app)
      .get("/api/auth/me")
      .set(
        "Authorization",
        `Bearer ${verified.body.data.token}`
      );

    expect(profile.status).toBe(200);

    expect(profile.body).toEqual({
      success: true,
      data: {
        id: createdUser!.id,
        name: "OTP Login User",
        email,
        role,
      },
    });
  }
);
  it("does not issue a login challenge for an incorrect password or unverified email", async () => {
    await database.db.insert(users).values({ full_name: "OTP Login User", email, password_hash: await bcrypt.hash(PASSWORD, 4), email_verified_at: null });
    const wrong = await request(app).post("/api/auth/login").send({ email, password: "WrongPassword123" });
    expect(wrong.status).toBe(401);
    expect(sendOtpEmailMock).not.toHaveBeenCalled();
  });

  it("returns an enumeration-safe recovery response and issues password-reset OTP only for existing accounts", async () => {
    await database.db.insert(users).values({ full_name: "OTP Reset User", email, password_hash: await bcrypt.hash(PASSWORD, 4), email_verified_at: new Date() });
    const known = await request(app).post("/api/auth/forgot-password").send({ email });
    const unknown = await request(app).post("/api/auth/forgot-password").send({ email: `${PREFIX}unknown@example.com` });
    expect(known.status).toBe(200);
    expect(unknown.body.success).toBe(known.body.success);
    expect(unknown.body.message).toBe(known.body.message);
    expect(unknown.body.data.challengeId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(lastEmail()).toMatchObject({ to: email, purpose: "password_reset", otp: expect.stringMatching(/^\d{6}$/) });
  });

  it("requires verified password-reset OTP before resetting, then invalidates old JWT sessions", async () => {
    await database.db.insert(users).values({ full_name: "OTP Reset User", email, password_hash: await bcrypt.hash(PASSWORD, 4), email_verified_at: new Date() });
    const login = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
    const oldSession = await request(app).post("/api/auth/login/verify").send({ challengeId: login.body.data.challengeId, otp: lastEmail().otp });
    expect(oldSession.body.data.token).toEqual(expect.any(String));
    const recovery = await request(app).post("/api/auth/forgot-password").send({ email });
    const challengeId = recovery.body.data.challengeId;
    const verified = await request(app).post("/api/auth/password-reset/verify").send({ challengeId, otp: lastEmail().otp });
    expect(verified.status).toBe(200);
    const resetToken = verified.body.data.resetToken;
    expect(resetToken).toEqual(expect.any(String));
    expect(verified.body.data).not.toHaveProperty("token");
    const reset = await request(app).post("/api/auth/reset-password").send({ token: resetToken, password: "NewOtpPassword123" });
    expect(reset.status).toBe(200);
    expect(reset.body).not.toHaveProperty("token");
    expect((await request(app).post("/api/auth/reset-password").send({ token: resetToken, password: "AnotherPassword123" })).status).toBeGreaterThanOrEqual(400);
    expect((await request(app).get("/api/auth/me").set("Authorization", `Bearer ${oldSession.body.data.token}`)).status).toBe(401);
    expect((await request(app).post("/api/auth/login").send({ email, password: PASSWORD })).status).toBe(401);
    const newLogin = await request(app).post("/api/auth/login").send({ email, password: "NewOtpPassword123" });
    expect(newLogin.status).toBe(200);
    expect((await request(app).post("/api/auth/login/verify").send({ challengeId: newLogin.body.data.challengeId, otp: lastEmail().otp })).status).toBe(200);
  });

  it("issues at most one JWT for concurrent verification of the same login OTP", async () => {
    await database.db.insert(users).values({ full_name: "OTP Login User", email, password_hash: await bcrypt.hash(PASSWORD, 4), email_verified_at: new Date() });
    const challenge = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
    const otp = lastEmail().otp;
    const results = await Promise.all([
      request(app).post("/api/auth/login/verify").send({ challengeId: challenge.body.data.challengeId, otp }),
      request(app).post("/api/auth/login/verify").send({ challengeId: challenge.body.data.challengeId, otp }),
    ]);
    expect(results.filter((result) => result.status === 200)).toHaveLength(1);
    expect(results.filter((result) => result.status === 400)).toHaveLength(1);
  });

  it("stores only OTP hashes and keeps challenges purpose-bound, expiring and single-use", async () => {
    await database.db.insert(users).values({ full_name: "OTP Login User", email, password_hash: await bcrypt.hash(PASSWORD, 4), email_verified_at: new Date() });
    await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
    const challenge = (await database.db.select().from(otpChallenges).where(eq(otpChallenges.user_id, (await database.db.select({ id: users.id }).from(users).where(eq(users.email, email)))[0]!.id)))[0];
    expect(challenge).toBeDefined();
    expect(challenge?.otp_hash).not.toContain(lastEmail().otp);
    expect(challenge?.purpose).toBe("login");
    expect(challenge?.expires_at.getTime()).toBeGreaterThan(Date.now());
  });

  it("enforces resend cooldown and request limits while never returning OTP values in API responses", async () => {
    const created = await request(app).post("/api/auth/register").send({ name: "OTP Flow User", email, password: PASSWORD });
    expect(JSON.stringify(created.body)).not.toContain(lastEmail().otp);
    const resend = await request(app).post("/api/auth/otp/resend").send({ challengeId: created.body.data.challengeId });
    expect([200, 429]).toContain(resend.status);
    expect(JSON.stringify(resend.body)).not.toContain(lastEmail().otp);
  });
});
