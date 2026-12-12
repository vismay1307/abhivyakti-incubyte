import { beforeAll, describe, expect, it } from "vitest";
import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";

const usersSchemaPath = "../../../../src/db/schema/users.js";

type UserRoleEnum = {
  enumValues: readonly string[];
};

let usersTable: PgTable | undefined;
let userRoleEnum: UserRoleEnum | undefined;

const getUsersConfig = () => {
  expect(usersTable).toBeDefined();

  return usersTable ? getTableConfig(usersTable) : undefined;
};

describe("Users database schema", () => {
  beforeAll(async () => {
    try {
      const schema = (await import(usersSchemaPath)) as {
        users: PgTable;
        userRoleEnum: UserRoleEnum;
      };

      usersTable = schema.users;
      userRoleEnum = schema.userRoleEnum;
    } catch {
      // Let the RED tests report the missing schema as failed expectations.
    }
  });

  it("defines the users table with the agreed fields and PostgreSQL types", () => {
    const config = getUsersConfig();
    const columns = config?.columns.map((column) => [column.name, column.getSQLType()]);

    expect(config?.name).toBe("users");
    expect(columns).toEqual([
      ["id", "uuid"],
      ["full_name", "varchar(255)"],
      ["email", "varchar(255)"],
      ["password_hash", "text"],
      ["email_verified_at", expect.stringMatching(/^timestamp/)],
      ["token_version", "integer"],
      ["role", "user_role"],
      ["created_at", expect.stringMatching(/^timestamp/)],
      ["updated_at", expect.stringMatching(/^timestamp/)],
    ]);
  });

  it("uses a required UUID primary key and requires user credentials", () => {
    const columns = getUsersConfig()?.columns;
    const byName = new Map(columns?.map((column) => [column.name, column]));

    expect(byName.get("id")?.primary).toBe(true);
    expect(byName.get("id")?.notNull).toBe(true);
    expect(byName.get("full_name")?.notNull).toBe(true);
    expect(byName.get("email")?.notNull).toBe(true);
    expect(byName.get("password_hash")?.notNull).toBe(true);
    expect(byName.get("email_verified_at")?.notNull).toBe(false);
    expect(byName.get("token_version")?.notNull).toBe(true);
    expect(byName.get("token_version")?.hasDefault).toBe(true);
    expect(byName.get("token_version")?.default).toBe(0);
  });

  it("enforces unique email addresses", () => {
    const emailColumn = getUsersConfig()?.columns.find(
      (column) => column.name === "email"
    );

    expect(emailColumn?.isUnique).toBe(true);
  });

  it("limits roles to customer and admin and defaults new users to customer", () => {
    const roleColumn = getUsersConfig()?.columns.find(
      (column) => column.name === "role"
    );

    expect(userRoleEnum?.enumValues).toEqual(["customer", "admin"]);
    expect(roleColumn?.notNull).toBe(true);
    expect(roleColumn?.hasDefault).toBe(true);
    expect(roleColumn?.default).toBe("customer");
  });

  it("requires created_at and updated_at timestamp fields", () => {
    const columns = getUsersConfig()?.columns;
    const byName = new Map(columns?.map((column) => [column.name, column]));

    for (const name of ["created_at", "updated_at"]) {
      expect(byName.get(name)?.getSQLType()).toMatch(/^timestamp/);
      expect(byName.get(name)?.notNull).toBe(true);
    }
  });
});
