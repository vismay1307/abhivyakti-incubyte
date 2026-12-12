import { LoaderCircle } from "lucide-react";

export function AuthLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="
        flex
        min-h-screen
        flex-col
        items-center
        justify-center
        gap-4
        bg-background
        px-4
      "
    >
      <LoaderCircle
        size={32}
        className="animate-spin text-primary"
        aria-hidden="true"
      />

      <p className="text-sm text-muted-foreground">
        Checking your session...
      </p>
    </div>
  );
}