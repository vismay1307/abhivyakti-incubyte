import type { Theme } from "../types/theme.types";

export const THEME_STORAGE_KEY = "abhivyakti-theme";

export function getStoredTheme(): Theme {
  try {
    const storedTheme = localStorage.getItem(
      THEME_STORAGE_KEY
    );

    if (
      storedTheme === "light" ||
      storedTheme === "dark"
    ) {
      return storedTheme;
    }
  } catch {
    // Storage may be unavailable.
    // Fall back to the default theme.
  }

  return "light";
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      theme
    );
  } catch {
    // The theme can still work in memory
    // even if persistence is unavailable.
  }
}