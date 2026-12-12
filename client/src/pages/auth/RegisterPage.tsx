import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { useMutation } from "@tanstack/react-query";

import { Link, useNavigate } from "react-router-dom";

import {
  registerSchema,
  type RegisterFormData,
} from "../../schemas/auth.schema";

import { registerUser } from "../../api/auth.api";

import { getApiErrorMessage } from "../../utils/api-error";

import { FormField } from "../../components/ui/FormField";

import { PasswordField } from "../../components/ui/PasswordField";

import { SubmitButton } from "../../components/ui/SubmitButton";

import { FormError } from "../../components/ui/FormError";

export function RegisterPage() {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),

    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const mutation = useMutation({
    mutationFn: registerUser,
    retry: false,
  });

  const isPending =
    mutation.isPending || isSubmitting;

  async function onSubmit(data: RegisterFormData) {
    if (mutation.isPending) {
      return;
    }

    try {
      await mutation.mutateAsync({
        name: data.name,
        email: data.email,
        password: data.password,
      });

      navigate("/login", {
        replace: true,
        state: {
          message:
            "Account created successfully. Please sign in.",
        },
      });
    } catch {
      // TanStack Query exposes the error through mutation.error.
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Create your account
        </h1>

        <p className="text-sm leading-relaxed text-muted-foreground">
          Join Abhivyakti and discover your next experience.
        </p>
      </div>

      <FormError
        message={
          mutation.isError
            ? getApiErrorMessage(
                mutation.error,
                "Registration failed. Please try again."
              )
            : null
        }
      />

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
      >
        <FormField
          {...register("name")}
          id="register-name"
          label="Full name"
          placeholder="Enter your full name"
          autoComplete="name"
          error={errors.name?.message}
          disabled={isPending}
        />

        <FormField
          {...register("email")}
          id="register-email"
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email?.message}
          disabled={isPending}
        />

        <PasswordField
          {...register("password")}
          id="register-password"
          label="Password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          error={errors.password?.message}
          disabled={isPending}
        />

        <PasswordField
          {...register("confirmPassword")}
          id="register-confirm-password"
          label="Confirm password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          disabled={isPending}
        />

        <SubmitButton
          label="Create Account"
          pendingLabel="Creating Account..."
          isPending={isPending}
        />
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-medium text-accent-foreground hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}