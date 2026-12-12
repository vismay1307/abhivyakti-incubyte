import { CircleAlert } from "lucide-react";

type FormErrorProps = {
  message?: string | null;
};

export function FormError({
  message,
}: FormErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="alert"
      className="
        flex items-start gap-3 rounded-lg
        border border-destructive/30
        bg-destructive/5 p-3
        text-sm text-destructive
      "
    >
      <CircleAlert
        size={18}
        className="mt-0.5 shrink-0"
        aria-hidden="true"
      />

      <p>{message}</p>
    </div>
  );
}