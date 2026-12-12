import { useState } from "react";

import type { ComponentPropsWithRef } from "react";

import { Eye, EyeOff } from "lucide-react";

type PasswordFieldProps =
  Omit<ComponentPropsWithRef<"input">, "type"> & {
    id: string;
    label: string;
    error?: string;
  };

export function PasswordField({
  id,
  label,
  error,
  disabled,
  ...inputProps
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  const toggleLabel = visible
    ? `Hide ${label.toLowerCase()}`
    : `Show ${label.toLowerCase()}`;

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-sm font-medium"
      >
        {label}
      </label>

      <div className="relative">
        <input
          {...inputProps}
          id={id}
          type={visible ? "text" : "password"}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : undefined
          }
          className={`
            h-11 w-full rounded-lg border
            bg-background px-3 pr-12 text-sm
            placeholder:text-muted-foreground
            focus:outline-none focus:ring-2
            focus:ring-ring/40
            disabled:opacity-60
            ${error ? "border-destructive" : "border-input"}
          `}
        />

        <button
          type="button"
          disabled={disabled}
          aria-label={toggleLabel}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
          className="
            absolute inset-y-0 right-0
            flex w-11 items-center justify-center
            rounded-r-lg text-muted-foreground
            hover:text-foreground
            focus-visible:outline-2
            focus-visible:outline-ring
          "
        >
          {visible ? (
            <EyeOff size={18} aria-hidden="true" />
          ) : (
            <Eye size={18} aria-hidden="true" />
          )}
        </button>
      </div>

      {error && (
        <p
          id={`${id}-error`}
          className="text-xs text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}