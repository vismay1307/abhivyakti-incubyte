import { defineConfig } from "drizzle-kit";
import { env } from "./src/config/index.js";
import { getDatabaseUrl } from "./src/db/index.js";

export default defineConfig({
  dialect: "postgresql",

  schema: "./src/db/schema/*.ts",

  out: "./drizzle",

  dbCredentials: {
    url: getDatabaseUrl(env),
  },

  verbose: true,
  strict: true,
});