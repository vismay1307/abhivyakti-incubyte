import {
  afterEach,
  describe,
  expect,
  it,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { ThemeToggle } from "../../../src/components/common/ThemeToggle";

import { ThemeProvider } from "../../../src/providers/ThemeProvider";

import { THEME_STORAGE_KEY } from "../../../src/utils/theme-storage";

function renderThemeToggle() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>
  );
}

describe("ThemeToggle", () => {
  afterEach(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.style.removeProperty(
      "color-scheme"
    );
  });

  it("should display a switch to dark mode button in light mode", () => {
    renderThemeToggle();

    expect(
      screen.getByRole("button", {
        name: "Switch to dark mode",
      })
    ).toBeInTheDocument();
  });

  it("should display a switch to light mode button in dark mode", () => {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      "dark"
    );

    renderThemeToggle();

    expect(
      screen.getByRole("button", {
        name: "Switch to light mode",
      })
    ).toBeInTheDocument();
  });

  it("should switch from light to dark when clicked", async () => {
    const user = userEvent.setup();

    renderThemeToggle();

    await user.click(
      screen.getByRole("button", {
        name: "Switch to dark mode",
      })
    );

    expect(
      document.documentElement
    ).toHaveClass("dark");

    expect(
      screen.getByRole("button", {
        name: "Switch to light mode",
      })
    ).toBeInTheDocument();
  });

  it("should switch from dark to light when clicked", async () => {
    const user = userEvent.setup();

    localStorage.setItem(
      THEME_STORAGE_KEY,
      "dark"
    );

    renderThemeToggle();

    await user.click(
      screen.getByRole("button", {
        name: "Switch to light mode",
      })
    );

    expect(
      document.documentElement
    ).not.toHaveClass("dark");

    expect(
      screen.getByRole("button", {
        name: "Switch to dark mode",
      })
    ).toBeInTheDocument();
  });
});