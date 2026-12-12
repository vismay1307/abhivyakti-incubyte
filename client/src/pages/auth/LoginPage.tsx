import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocation } from "react-router-dom";
import { loginSchema, type LoginFormData } from "../../schemas/auth.schema";
import { useAuth } from "../../hooks/useAuth";
import { getApiErrorMessage } from "../../utils/api-error";
import { FormField } from "../../components/ui/FormField";
import { PasswordField } from "../../components/ui/PasswordField";
import { SubmitButton } from "../../components/ui/SubmitButton";
import { OtpInput } from "../../components/auth/OtpInput";
import { verifyLoginOtp, verifyRegistrationOtp, resendOtp } from "../../api/auth.api";
import type { LoginChallenge } from "../../types/auth.types";

export function LoginPage() {
  const { login, completeLogin } = useAuth();
  const location = useLocation();
  const [challenge, setChallenge] = useState<LoginChallenge | null>(null);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(typeof location.state?.message === "string" ? location.state.message : "");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormData>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  async function onSubmit(credentials: LoginFormData) {
    setError("");
    try {
      const result = await login(credentials);
      setChallenge(result);
      setOtp("");
      setSeconds(60);
      setMessage("");
    } catch (cause) { setError(getApiErrorMessage(cause, "Unable to sign in. Please try again.")); }
  }

  async function onVerify() {
    if (!challenge || otp.length !== 6) return;
    setBusy(true); setError("");
    try {
      if (challenge.purpose === "registration") {
        await verifyRegistrationOtp({ challengeId: challenge.challengeId, otp });
        setChallenge(null);
        setMessage("Email verified. Please sign in again.");
      } else {
        completeLogin(await verifyLoginOtp({ challengeId: challenge.challengeId, otp }));
      }
    } catch (cause) { setError(getApiErrorMessage(cause, "The code is invalid or expired.")); }
    finally { setBusy(false); }
  }

  async function onResend() {
    if (!challenge) return;
    setError("");
    try { await resendOtp({ challengeId: challenge.challengeId }); setSeconds(60); setOtp(""); }
    catch (cause) { setError(getApiErrorMessage(cause, "Unable to resend the code.")); }
  }

  return <div className="space-y-6">
    {challenge ? <>
      <div className="space-y-2"><h1 className="text-2xl font-semibold">Verify your email</h1><p className="text-sm text-muted-foreground">Enter the six-digit code sent to {challenge.email ?? "your email address"}.</p></div>
      {error && <div role="alert" className="text-sm text-destructive">{error}</div>}
      <OtpInput value={otp} onChange={setOtp} disabled={busy} resendInSeconds={seconds} onResend={() => void onResend()} />
      <button type="button" onClick={() => void onVerify()} disabled={busy || otp.length !== 6} className="w-full rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">Verify code</button>
      <button type="button" onClick={() => { setChallenge(null); setError(""); }} className="w-full text-sm underline">Use a different account</button>
    </> : <>
      <div className="space-y-2"><h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1><p className="text-sm leading-relaxed text-muted-foreground">Sign in to discover events and manage your bookings.</p></div>
      {message && <div role="status" className="rounded-lg border p-3 text-sm">{message}</div>}
      {error && <div role="alert" className="text-sm text-destructive">{error}</div>}
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormField {...register("email")} id="login-email" label="Email address" type="email" placeholder="you@example.com" autoComplete="email" error={errors.email?.message} disabled={isSubmitting} />
        <PasswordField {...register("password")} id="login-password" label="Password" placeholder="Enter your password" autoComplete="current-password" error={errors.password?.message} disabled={isSubmitting} />
        <SubmitButton label="Sign In" pendingLabel="Signing In..." isPending={isSubmitting} />
      </form>
      <p className="text-right text-sm"><Link to="/forgot-password" className="font-medium text-accent-foreground hover:underline">Forgot Password?</Link></p>
      <p className="text-center text-sm text-muted-foreground">Don't have an account? <Link to="/register" className="font-medium text-accent-foreground hover:underline">Create an account</Link></p>
    </>}
  </div>;
}
