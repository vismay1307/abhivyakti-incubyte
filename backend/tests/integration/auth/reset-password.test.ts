import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import request from "supertest";
import { createHash, randomBytes } from "node:crypto";
import { eq, like } from "drizzle-orm";

import { createApp } from "../../../src/app.js";
import { env } from "../../../src/config/index.js";
import { createDatabase, closeDatabase } from "../../../src/db/index.js";
import { passwordResetTokens } from "../../../src/db/schema/password-reset-tokens.js";
import { users } from "../../../src/db/schema/users.js";
import { hashPassword } from "../../../src/utils/password.js";

const EMAIL_PREFIX = "reset-password-test-";
const ENDPOINT = "/api/auth/reset-password";
const OLD_PASSWORD = "OldPassword123";
const NEW_PASSWORD = "NewPassword456";

describe("POST /api/auth/reset-password", () => {
  let database: ReturnType<typeof createDatabase>;
  let app: ReturnType<typeof createApp>;
  let customerId: string;
  let adminId: string;
  let customerEmail: string;
  let adminEmail: string;
  let passwordHash: string;
  let accountSequence = 0;

  const cleanup = async () => {
    if (!database) return;
    await database.db
      .delete(users)
      .where(like(users.email, `${EMAIL_PREFIX}%@example.com`));
  };

  const createToken = async (
    userId: string,
    options: { expiresAt?: Date; usedAt?: Date } = {}
  ) => {
    const rawToken = randomBytes(32).toString("base64url");
    await database.db.insert(passwordResetTokens).values({
      user_id: userId,
      token_hash: createHash("sha256").update(rawToken).digest("hex"),
      expires_at: options.expiresAt ?? new Date(Date.now() + 15 * 60 * 1000),
      used_at: options.usedAt ?? null,
    });
    return rawToken;
  };

  const resetPassword = (token: string, password = NEW_PASSWORD) =>
    request(app).post(ENDPOINT).send({ token, password });

  const login = (email: string, password: string) =>
    request(app).post("/api/auth/login").send({ email, password });

  const findTokens = (userId: string) => database.db
    .select()
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.user_id, userId));

  beforeAll(async () => {
    if (
      env.NODE_ENV !== "test" ||
      !env.TEST_DATABASE_URL ||
      env.TEST_DATABASE_URL === env.DATABASE_URL
    ) {
      throw new Error("Isolated test database required");
    }

    database = createDatabase(env.TEST_DATABASE_URL);
    passwordHash = await hashPassword(OLD_PASSWORD);

    await database.pool.query(
      "DROP TRIGGER IF EXISTS reset_password_test_fail_update ON users"
    );
    await database.pool.query(
      "DROP FUNCTION IF EXISTS reset_password_test_fail_update_fn()"
    );
    await database.pool.query(`
      CREATE FUNCTION reset_password_test_fail_update_fn()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        IF OLD.email LIKE 'reset-password-test-rollback-%@example.com' THEN
          RAISE EXCEPTION 'simulated password update failure';
        END IF;
        RETURN NEW;
      END;
      $$
    `);
    await database.pool.query(`
      CREATE TRIGGER reset_password_test_fail_update
      BEFORE UPDATE OF password_hash ON users
      FOR EACH ROW EXECUTE FUNCTION reset_password_test_fail_update_fn()
    `);
  });

  beforeEach(async () => {
    await cleanup();
    accountSequence += 1;
    const suffix = `${Date.now()}-${accountSequence}`;
    customerEmail = `${EMAIL_PREFIX}customer-${suffix}@example.com`;
    adminEmail = `${EMAIL_PREFIX}admin-${suffix}@example.com`;

    const [customer] = await database.db.insert(users).values({
      full_name: "Reset Test Customer",
      email: customerEmail,
      password_hash: passwordHash,
      role: "customer",
    }).returning({ id: users.id });
    const [admin] = await database.db.insert(users).values({
      full_name: "Reset Test Admin",
      email: adminEmail,
      password_hash: passwordHash,
      role: "admin",
    }).returning({ id: users.id });

    if (!customer || !admin) throw new Error("Failed to create reset test accounts");
    customerId = customer.id;
    adminId = admin.id;
    app = createApp(env.CLIENT_URL, undefined, database.db);
  });

  afterAll(async () => {
    if (!database) return;
    try {
      await cleanup();
      await database.pool.query(
        "DROP TRIGGER IF EXISTS reset_password_test_fail_update ON users"
      );
      await database.pool.query(
        "DROP FUNCTION IF EXISTS reset_password_test_fail_update_fn()"
      );
    } finally {
      await closeDatabase(database.pool);
    }
  });

  it.each([
    ["customer", "customer"] as const,
    ["administrator", "admin"] as const,
  ])("resets the password for a %s account without logging it in", async (_label, role) => {
    const userId = role === "admin" ? adminId : customerId;
    const email = role === "admin" ? adminEmail : customerEmail;
    const token = await createToken(userId);
    await createToken(userId);

    const response = await resetPassword(token);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body).not.toHaveProperty("token");
    expect(response.body).not.toHaveProperty("data");
    expect((await login(email, OLD_PASSWORD)).status).toBe(401);
    const newLogin = await login(email, NEW_PASSWORD);
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.data.user.role).toBe(role);

    const tokens = await findTokens(userId);
    expect(tokens.length).toBeGreaterThanOrEqual(2);
    expect(tokens.every((item) => item.used_at !== null)).toBe(true);
  });

  it("rejects tokens that are unknown, expired, or already used", async () => {
    const expired = await createToken(customerId, {
      expiresAt: new Date(Date.now() - 1000),
    });
    const used = await createToken(customerId, {
      usedAt: new Date(),
    });

    for (const token of ["unknown-reset-token", expired, used]) {
      const response = await resetPassword(token);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("INVALID_RESET_TOKEN");
    }
    expect((await login(customerEmail, OLD_PASSWORD)).status).toBe(200);
  });

  it.each([
    ["too short", "short"],
    ["over bcrypt's byte limit", "é".repeat(37)],
  ])("rejects a password that is %s without consuming the token", async (_case, password) => {
    const token = await createToken(customerId);
    const response = await resetPassword(token, password);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    const [stored] = await findTokens(customerId);
    expect(stored?.used_at).toBeNull();
    expect((await login(customerEmail, OLD_PASSWORD)).status).toBe(200);
  });

  it("allows only one of two concurrent requests to consume the same token", async () => {
    const token = await createToken(customerId);
    const responses = await Promise.all([
      resetPassword(token, "ConcurrentPassword111"),
      resetPassword(token, "ConcurrentPassword222"),
    ]);

    expect(responses.filter((response) => response.status === 200)).toHaveLength(1);
    expect(responses.every((response) => [200, 400, 409].includes(response.status))).toBe(true);
    expect((await findTokens(customerId)).filter((item) => item.used_at === null)).toHaveLength(0);
  });

  it("invalidates JWTs issued before the password reset", async () => {
    const loginResponse = await login(customerEmail, OLD_PASSWORD);
    expect(loginResponse.status).toBe(200);
    const existingJwt = loginResponse.body.data.token as string;
    const resetToken = await createToken(customerId);

    expect((await resetPassword(resetToken)).status).toBe(200);

    const protectedResponse = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${existingJwt}`);
    expect(protectedResponse.status).toBe(401);
  });

  it("rolls back token consumption when the password update fails", async () => {
    const rollbackEmail = `${EMAIL_PREFIX}rollback-${Date.now()}@example.com`;
    const [rollbackUser] = await database.db.insert(users).values({
      full_name: "Reset Rollback Account",
      email: rollbackEmail,
      password_hash: passwordHash,
      role: "customer",
    }).returning({ id: users.id });
    if (!rollbackUser) throw new Error("Failed to create rollback account");
    const token = await createToken(rollbackUser.id);

    const response = await resetPassword(token);

    expect(response.status).toBe(500);
    const [stored] = await findTokens(rollbackUser.id);
    expect(stored?.used_at).toBeNull();
    expect((await login(rollbackEmail, OLD_PASSWORD)).status).toBe(200);
  });
});
