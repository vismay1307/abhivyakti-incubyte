import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import {
  forgotPasswordSchema,
  type ForgotPasswordFormData,
} from "../../schemas/auth.schema";
import { requestPasswordReset } from "../../api/auth.api";
import { FormField } from "../../components/ui/FormField";
import { SubmitButton } from "../../components/ui/SubmitButton";
import { FormError } from "../../components/ui/FormError";
import { getApiErrorMessage } from "../../utils/api-error";

const SUCCESS_MESSAGE =
  "If an account exists for that email, password reset instructions have been sent.";

export function ForgotPasswordPage() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const mutation = useMutation({
    mutationFn: requestPasswordReset,
    retry: false,
  });
  const isPending = mutation.isPending || isSubmitting;

  async function onSubmit(data: ForgotPasswordFormData) {
    if (mutation.isPending) return;
    try {
      await mutation.mutateAsync(data);
    } catch {
      // The mutation error is rendered below.
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Forgot your password?
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Enter your email address and we’ll send instructions if an account exists.
        </p>
      </div>

      {mutation.isSuccess && (
        <div
          role="status"
          className="rounded-lg border border-success/30 bg-success/5 p-3 text-sm text-success"
        >
          {SUCCESS_MESSAGE}
        </div>
      )}

      <FormError
        message={
          mutation.isError
            ? getApiErrorMessage(
                mutation.error,
                "Unable to send a reset link. Please try again."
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
          id="forgot-password-email"
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email?.message}
          disabled={isPending}
        />

        <SubmitButton
          label="Send Reset Link"
          pendingLabel="Sending..."
          isPending={isPending}
        />
      </form>

      <p className="text-center text-sm text-muted-foreground">
        <Link
          to="/login"
          className="font-medium text-accent-foreground hover:underline"
        >
          Back to Login
        </Link>
      </p>
    </div>
  );
}
