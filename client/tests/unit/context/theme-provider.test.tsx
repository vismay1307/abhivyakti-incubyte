import {
  afterEach,
  describe,
  expect,
  it,
} from "vitest";

import {
  act,
  renderHook,
} from "@testing-library/react";

import { ThemeProvider } from "../../../src/providers/ThemeProvider";

import { useTheme } from "../../../src/hooks/useTheme";

import { THEME_STORAGE_KEY } from "../../../src/utils/theme-storage";

describe("ThemeProvider", () => {
  afterEach(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.style.removeProperty(
      "color-scheme"
    );
  });

  it("should use light as the default theme", () => {
    const { result } = renderHook(
      () => useTheme(),
      { wrapper: ThemeProvider }
    );

    expect(result.current.theme).toBe("light");
  });

  it("should restore a previously stored dark theme", () => {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      "dark"
    );

    const { result } = renderHook(
      () => useTheme(),
      { wrapper: ThemeProvider }
    );

    expect(result.current.theme).toBe("dark");

    expect(
      document.documentElement
    ).toHaveClass("dark");
  });

  it("should toggle from light to dark", () => {
    const { result } = renderHook(
      () => useTheme(),
      { wrapper: ThemeProvider }
    );

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme).toBe("dark");
  });

  it("should toggle from dark to light", () => {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      "dark"
    );

    const { result } = renderHook(
      () => useTheme(),
      { wrapper: ThemeProvider }
    );

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme).toBe("light");
  });

  it("should apply the dark class to the HTML element", () => {
    const { result } = renderHook(
      () => useTheme(),
      { wrapper: ThemeProvider }
    );

    act(() => {
      result.current.toggleTheme();
    });

    expect(
      document.documentElement
    ).toHaveClass("dark");
  });

  it("should remove the dark class when switching to light", () => {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      "dark"
    );

    const { result } = renderHook(
      () => useTheme(),
      { wrapper: ThemeProvider }
    );

    act(() => {
      result.current.toggleTheme();
    });

    expect(
      document.documentElement
    ).not.toHaveClass("dark");
  });

  it("should persist theme changes", () => {
    const { result } = renderHook(
      () => useTheme(),
      { wrapper: ThemeProvider }
    );

    act(() => {
      result.current.toggleTheme();
    });

    expect(
      localStorage.getItem(THEME_STORAGE_KEY)
    ).toBe("dark");
  });

  it("should throw when useTheme is used outside ThemeProvider", () => {
    expect(() => {
      renderHook(() => useTheme());
    }).toThrow(
      "useTheme must be used within a ThemeProvider"
    );
  });
});