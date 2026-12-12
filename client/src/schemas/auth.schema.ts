import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(255, "Email is too long")
  .email("Enter a valid email address");

function isValidPasswordLength(
  password: string
): boolean {
  return new TextEncoder().encode(password).length <= 72;
}

const registerPasswordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .refine(isValidPasswordLength, {
    message: "Password must not exceed 72 bytes",
  });

const loginPasswordSchema = z
  .string()
  .min(1, "Password is required")
  .refine(isValidPasswordLength, {
    message: "Password must not exceed 72 bytes",
  });

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(100, "Name must not exceed 100 characters"),

    email: emailSchema,

    password: registerPasswordSchema,

    confirmPassword: z
      .string()
      .min(1, "Please confirm your password"),
  })
  .strict()
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

export const loginSchema = z
  .object({
    email: emailSchema,
    password: loginPasswordSchema,
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export type RegisterFormData = z.infer<
  typeof registerSchema
>;

export type LoginFormData = z.infer<
  typeof loginSchema
>;

export type ForgotPasswordFormData = z.infer<
  typeof forgotPasswordSchema
>;
