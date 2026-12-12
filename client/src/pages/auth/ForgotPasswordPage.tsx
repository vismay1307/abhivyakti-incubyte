import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { requestPasswordReset, resendOtp, resetPasswordWithToken, verifyPasswordResetOtp } from "../../api/auth.api";
import { OtpInput } from "../../components/auth/OtpInput";
import { getApiErrorMessage } from "../../utils/api-error";

type Stage = "email" | "otp" | "password";

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [stage, setStage] = useState<Stage>("email");
  const [email, setEmail] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  async function sendCode(event: React.FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const result = await requestPasswordReset({ email: email.trim().toLowerCase() });
      setChallengeId(result.challengeId); setStage("otp"); setSeconds(60);
    } catch (cause) { setError(getApiErrorMessage(cause, "Unable to request a code.")); }
    finally { setBusy(false); }
  }

  async function verifyCode() {
    if (otp.length !== 6) return;
    setError(""); setBusy(true);
    try {
      const result = await verifyPasswordResetOtp({ challengeId, otp });
      setResetToken(result.resetToken); setStage("password");
    } catch (cause) { setError(getApiErrorMessage(cause, "The code is invalid or expired.")); }
    finally { setBusy(false); }
  }

  async function resendCode() {
    setError("");
    try {
      const result = await resendOtp({ challengeId });
      setChallengeId(result.challengeId);
      setOtp(""); setSeconds(60);
    } catch (cause) { setError(getApiErrorMessage(cause, "Unable to resend the code.")); }
  }

  async function reset(event: React.FormEvent) {
    event.preventDefault(); setError("");
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) { setError("Password must contain 8 to 72 UTF-8 bytes."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    setBusy(true);
    try {
      await resetPasswordWithToken({ token: resetToken, password });
      setResetToken("");
      navigate("/login", { replace: true, state: { message: "Password reset successfully. Please sign in." } });
    } catch (cause) { setError(getApiErrorMessage(cause, "Unable to reset your password.")); }
    finally { setBusy(false); }
  }

  return <div className="space-y-6">
    <div className="space-y-2"><h1 className="text-2xl font-semibold tracking-tight">Forgot your password?</h1><p className="text-sm leading-relaxed text-muted-foreground">{stage === "email" ? "Enter your email address and we’ll send a verification code if an account exists." : stage === "otp" ? `Enter the code sent to ${email}.` : "Choose a new password for your account."}</p></div>
    {error && <div role="alert" className="text-sm text-destructive">{error}</div>}
    {stage === "email" && <form noValidate onSubmit={(event) => void sendCode(event)} className="space-y-5">
      <label htmlFor="recovery-email" className="block text-sm font-medium">Email address</label>
      <input id="recovery-email" aria-label="Email address" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="w-full rounded-md border bg-background px-3 py-2" />
      <button type="submit" disabled={busy} className="w-full rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{busy ? "Sending..." : "Send Code"}</button>
    </form>}
    {stage === "otp" && <div className="space-y-5">
      <OtpInput value={otp} onChange={setOtp} disabled={busy} onResend={() => void resendCode()} resendInSeconds={seconds} />
      <button type="button" onClick={() => void verifyCode()} disabled={busy || otp.length !== 6} className="w-full rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">Verify code</button>
    </div>}
    {stage === "password" && <form noValidate onSubmit={(event) => void reset(event)} className="space-y-5">
      <label htmlFor="new-password" className="block text-sm font-medium">New password</label>
      <input id="new-password" aria-label="New password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required className="w-full rounded-md border bg-background px-3 py-2" />
      <label htmlFor="confirm-password" className="block text-sm font-medium">Confirm password</label>
      <input id="confirm-password" aria-label="Confirm password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required className="w-full rounded-md border bg-background px-3 py-2" />
      <button type="submit" disabled={busy} className="w-full rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{busy ? "Resetting..." : "Reset password"}</button>
    </form>}
    <p className="text-center text-sm text-muted-foreground"><Link to="/login" className="font-medium text-accent-foreground hover:underline">Back to Login</Link></p>
  </div>;
}
