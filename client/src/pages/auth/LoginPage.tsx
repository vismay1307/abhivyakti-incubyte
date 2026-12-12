import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { useMutation } from "@tanstack/react-query";

import {
  Link,
  useLocation,
} from "react-router-dom";

import { CircleCheck } from "lucide-react";

import {
  loginSchema,
  type LoginFormData,
} from "../../schemas/auth.schema";

import { useAuth } from "../../hooks/useAuth";

import { getApiErrorMessage } from "../../utils/api-error";

import { FormField } from "../../components/ui/FormField";

import { PasswordField } from "../../components/ui/PasswordField";

import { SubmitButton } from "../../components/ui/SubmitButton";

import { FormError } from "../../components/ui/FormError";

export function LoginPage() {
  const { login } = useAuth();

  const location = useLocation();

  const successMessage =
    typeof location.state?.message === "string"
      ? location.state.message
      : null;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),

    defaultValues: {
      email: "",
      password: "",
    },
  });

  const mutation = useMutation({
    mutationFn: login,
    retry: false,
  });

  const isPending =
    mutation.isPending || isSubmitting;

  async function onSubmit(data: LoginFormData) {
    if (mutation.isPending) {
      return;
    }

    try {
      await mutation.mutateAsync(data);

      // GuestRoute handles navigation when
      // AuthContext becomes authenticated.
    } catch {
      // Error is available through mutation.error.
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back
        </h1>

        <p className="text-sm leading-relaxed text-muted-foreground">
          Sign in to discover events and manage your bookings.
        </p>
      </div>

      {successMessage && (
        <div
          role="status"
          className="
            flex items-start gap-3 rounded-lg
            border border-success/30
            bg-success/5 p-3 text-sm text-success
          "
        >
          <CircleCheck
            size={18}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />

          <p>{successMessage}</p>
        </div>
      )}

      <FormError
        message={
          mutation.isError
            ? getApiErrorMessage(
                mutation.error,
                "Unable to sign in. Please try again."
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
          {...register("email")}
          id="login-email"
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email?.message}
          disabled={isPending}
        />

        <PasswordField
          {...register("password")}
          id="login-password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          error={errors.password?.message}
          disabled={isPending}
        />

        <SubmitButton
          label="Sign In"
          pendingLabel="Signing In..."
          isPending={isPending}
        />
      </form>

      <p className="text-right text-sm">
        <Link
          to="/forgot-password"
          className="font-medium text-accent-foreground hover:underline"
        >
          Forgot Password?
        </Link>
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Don't have an account?{" "}
        <Link
          to="/register"
          className="font-medium text-accent-foreground hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
