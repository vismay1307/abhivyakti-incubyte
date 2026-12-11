import { z } from "zod";

export const registerSchema = z
  .object({
    // 1. Name validation
    name: z
      .string()
      .min(2, "Name must contain at least 2 characters")
      .max(100, "Name cannot exceed 100 characters"),

    // 2. Email validation and normalization
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address"),

    // 3. Password validation
    password: z
      .string()
      .min(8, "Password must contain at least 8 characters")
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        {
          message: "Password cannot exceed 72 UTF-8 bytes",
        }
      ),
  })
  .strict();

// Generate TypeScript type from the Zod schema
export type RegisterInput = z.infer<typeof registerSchema>;