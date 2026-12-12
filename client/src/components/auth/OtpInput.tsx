import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
  onResend?: () => void;
  resendInSeconds?: number;
};

export function OtpInput({ value, onChange, disabled = false, error, onResend, resendInSeconds = 0 }: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = value.padEnd(6, " ").slice(0, 6).split("");
  const updateDigit = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = digits.map((current) => current.trim());
    next[index] = digit;
    onChange(next.join(""));
    if (digit && index < 5) refs.current[index + 1]?.focus();
  };
  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    refs.current[Math.min(pasted.length, 5)]?.focus();
  };
  const keyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === "ArrowLeft" && index > 0) refs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < 5) refs.current[index + 1]?.focus();
    if (event.key === "Backspace" && !digits[index]?.trim() && index > 0) refs.current[index - 1]?.focus();
  };

  return <div>
    <div className="flex gap-2" role="group" aria-label="Verification code">
      {Array.from({ length: 6 }, (_, index) => <input
        key={index}
        ref={(element) => { refs.current[index] = element; }}
        aria-label={`Verification code digit ${index + 1}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "otp-input-error" : undefined}
        inputMode="numeric"
        autoComplete={index === 0 ? "one-time-code" : "off"}
        maxLength={1}
        pattern="[0-9]*"
        type="text"
        value={digits[index]?.trim() ?? ""}
        disabled={disabled}
        onChange={(event) => updateDigit(index, event.target.value)}
        onPaste={paste}
        onKeyDown={(event) => keyDown(event, index)}
        className="h-12 w-11 rounded-md border bg-background text-center text-lg"
      />)}
    </div>
    {error && <p id="otp-input-error" role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    {onResend && <button type="button" onClick={onResend} disabled={disabled || resendInSeconds > 0} className="mt-3 text-sm underline disabled:opacity-50">
      {resendInSeconds > 0 ? `Resend code in ${resendInSeconds}s` : "Resend code"}
    </button>}
  </div>;
}
