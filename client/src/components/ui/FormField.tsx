import type { ComponentPropsWithRef } from "react";

type FormFieldProps =
  ComponentPropsWithRef<"input"> & {
    id: string;
    label: string;
    error?: string;
  };

export function FormField({
  id,
  label,
  error,
  className = "",
  ...inputProps
}: FormFieldProps) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-sm font-medium"
      >
        {label}
      </label>

      <input
        {...inputProps}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${id}-error` : undefined
        }
        className={`
          h-11 w-full rounded-lg border
          bg-background px-3 text-sm
          placeholder:text-muted-foreground
          focus:outline-none focus:ring-2
          focus:ring-ring/40
          disabled:cursor-not-allowed
          disabled:opacity-60
          ${error ? "border-destructive" : "border-input"}
          ${className}
        `}
      />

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