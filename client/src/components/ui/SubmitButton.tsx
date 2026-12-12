import { LoaderCircle } from "lucide-react";

type SubmitButtonProps = {
  label: string;
  pendingLabel: string;
  isPending: boolean;
};

export function SubmitButton({
  label,
  pendingLabel,
  isPending,
}: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={isPending}
      aria-busy={isPending}
      className="
        flex min-h-11 w-full items-center
        justify-center gap-2 rounded-lg
        border border-primary-border
        bg-primary px-4 py-3
        text-sm font-semibold
        text-primary-foreground
        transition-colors
        hover:bg-primary-hover
        active:bg-primary-active
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-ring
        disabled:cursor-not-allowed
        disabled:opacity-60
      "
    >
      {isPending && (
        <LoaderCircle
          size={17}
          className="animate-spin"
          aria-hidden="true"
        />
      )}

      {isPending ? pendingLabel : label}
    </button>
  );
}