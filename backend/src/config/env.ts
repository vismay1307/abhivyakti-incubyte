import { z } from "zod";

// Reusable PostgreSQL URL validation schema
const postgresUrlSchema = z
  .string()
  .url()
  .refine(
    (url) =>
      url.startsWith("postgresql://") ||
      url.startsWith("postgres://"),
    {
      message: "Must be a valid PostgreSQL URL",
    }
  );

// Environment variable validation schema
const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]),

    PORT: z.coerce.number().int().min(1).max(65535),

    DATABASE_URL: postgresUrlSchema,

    TEST_DATABASE_URL: postgresUrlSchema.optional(),

    JWT_SECRET: z.string().trim().min(1),

    JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*[smhd]$/, {
      message: "Must be a valid duration, such as 30m, 24h or 7d",
    }),

    CLIENT_URL: z
      .string()
      .url()
      .refine(
        (url) =>
          url.startsWith("http://") ||
          url.startsWith("https://"),
        {
          message: "Must be a valid HTTP or HTTPS URL",
        }
      ),
  })
  .superRefine((env, ctx) => {
    // Test database URL is mandatory in the test environment
    if (env.NODE_ENV === "test" && !env.TEST_DATABASE_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["TEST_DATABASE_URL"],
        message: "TEST_DATABASE_URL is required in test environment",
      });
    }
  });

// Infer TypeScript type directly from the Zod schema
export type Env = z.infer<typeof envSchema>;

// Independent environment validation function
export const validateEnv = (
  env: Record<string, string | undefined>
): Env => {
  return envSchema.parse(env);
};