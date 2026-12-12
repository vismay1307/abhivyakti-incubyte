import { Moon, Sun } from "lucide-react";

import { useTheme } from "../../hooks/useTheme";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  const isDark = theme === "dark";

  const label = isDark
    ? "Switch to light mode"
    : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="
        inline-flex
        h-10
        w-10
        shrink-0
        items-center
        justify-center
        rounded-lg
        border
        border-border
        bg-card
        text-foreground
        transition-colors
        hover:bg-accent-soft
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-ring
      "
    >
      {isDark ? (
        <Sun
          size={19}
          aria-hidden="true"
        />
      ) : (
        <Moon
          size={19}
          aria-hidden="true"
        />
      )}
    </button>
  );
}