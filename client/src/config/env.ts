import { z } from "zod";

const envSchema = z.object({
  VITE_API_URL: z
    .string()
    .trim()
    .url()
    .refine(
      (url) => /^https?:\/\//i.test(url),
      {
        message: "API URL must use HTTP or HTTPS",
      }
    )
    .transform((url) =>
      url.replace(/\/+$/, "")
    ),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(input: unknown): Env {
  return envSchema.parse(input);
}

export const env = validateEnv(import.meta.env);