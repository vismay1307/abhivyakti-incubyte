import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { registerSchema, type RegisterFormData } from "../../schemas/auth.schema";
import { registerUser, resendOtp, verifyRegistrationOtp } from "../../api/auth.api";
import { getApiErrorMessage } from "../../utils/api-error";
import { FormField } from "../../components/ui/FormField";
import { PasswordField } from "../../components/ui/PasswordField";
import { SubmitButton } from "../../components/ui/SubmitButton";
import { OtpInput } from "../../components/auth/OtpInput";
import type { OtpChallenge } from "../../types/auth.types";

export function RegisterPage() {
  const navigate = useNavigate();
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterFormData>({ resolver: zodResolver(registerSchema), defaultValues: { name: "", email: "", password: "", confirmPassword: "" } });

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  async function onSubmit(data: RegisterFormData) {
    setError("");
    try {
      const result = await registerUser({ name: data.name, email: data.email, password: data.password });
      setChallenge(result); setOtp(""); setSeconds(60);
    } catch (cause) { setError(getApiErrorMessage(cause, "Registration failed. Please try again.")); }
  }

  async function onVerify() {
    if (!challenge || otp.length !== 6) return;
    setBusy(true); setError("");
    try {
      await verifyRegistrationOtp({ challengeId: challenge.challengeId, otp });
      navigate("/login", { replace: true, state: { message: "Email verified. Please sign in." } });
    } catch (cause) { setError(getApiErrorMessage(cause, "The code is invalid or expired.")); }
    finally { setBusy(false); }
  }

  async function onResend() {
    if (!challenge) return;
    try { await resendOtp({ challengeId: challenge.challengeId }); setSeconds(60); setOtp(""); }
    catch (cause) { setError(getApiErrorMessage(cause, "Unable to resend the code.")); }
  }

  return <div className="space-y-6">
    {challenge ? <>
      <div className="space-y-2"><h1 className="text-2xl font-semibold">Verify your email</h1><p className="text-sm text-muted-foreground">Enter the six-digit code sent to {challenge.email ?? "your email address"}.</p></div>
      {error && <div role="alert" className="text-sm text-destructive">{error}</div>}
      <OtpInput value={otp} onChange={setOtp} disabled={busy} error={undefined} onResend={() => void onResend()} resendInSeconds={seconds} />
      <button type="button" onClick={() => void onVerify()} disabled={busy || otp.length !== 6} className="w-full rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">Verify code</button>
      <button type="button" onClick={() => setChallenge(null)} className="w-full text-sm underline">Back to registration</button>
    </> : <>
      <div className="space-y-2"><h1 className="text-2xl font-semibold tracking-tight">Create your account</h1><p className="text-sm leading-relaxed text-muted-foreground">Join Abhivyakti and discover your next experience.</p></div>
      {error && <div role="alert" className="text-sm text-destructive">{error}</div>}
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormField {...register("name")} id="register-name" label="Full name" placeholder="Enter your full name" autoComplete="name" error={errors.name?.message} disabled={isSubmitting} />
        <FormField {...register("email")} id="register-email" label="Email address" type="email" placeholder="you@example.com" autoComplete="email" error={errors.email?.message} disabled={isSubmitting} />
        <PasswordField {...register("password")} id="register-password" label="Password" placeholder="At least 8 characters" autoComplete="new-password" error={errors.password?.message} disabled={isSubmitting} />
        <PasswordField {...register("confirmPassword")} id="register-confirm-password" label="Confirm password" placeholder="Re-enter your password" autoComplete="new-password" error={errors.confirmPassword?.message} disabled={isSubmitting} />
        <SubmitButton label="Create Account" pendingLabel="Creating Account..." isPending={isSubmitting} />
      </form>
      <p className="text-center text-sm text-muted-foreground">Already have an account? <Link to="/login" className="font-medium text-accent-foreground hover:underline">Sign in</Link></p>
    </>}
  </div>;
}
