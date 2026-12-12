import { z } from "zod";

export const registerSchema = z
  .object({
    name: z
      .string()
      .min(2, "Name must contain at least 2 characters")
      .max(100, "Name cannot exceed 100 characters"),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address"),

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

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(255, "Email cannot exceed 255 characters")
      .email("Invalid email address"),

    password: z
      .string()
      .min(1, "Password is required")
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        {
          message: "Password cannot exceed 72 UTF-8 bytes",
        }
      ),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(255, "Email cannot exceed 255 characters")
      .email("Invalid email address"),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1).max(256),
    password: registerSchema.shape.password,
  })
  .strict();

export const otpChallengeSchema = z.object({
  challengeId: z.string().uuid(),
  otp: z.string().regex(/^\d{6}$/, "Code must contain exactly six digits"),
}).strict();

export const challengeIdSchema = z.object({ challengeId: z.string().uuid() }).strict();

export type LoginInput = z.infer<typeof loginSchema>;

export type ForgotPasswordInput = z.infer<
  typeof forgotPasswordSchema
>;

export type ResetPasswordInput = z.infer<
  typeof resetPasswordSchema
>;
