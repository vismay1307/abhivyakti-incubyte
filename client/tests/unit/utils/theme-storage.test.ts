import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  getStoredTheme,
  saveTheme,
  THEME_STORAGE_KEY,
} from "../../../src/utils/theme-storage";

describe("Theme Storage", () => {
  it("should return light when no theme is stored", () => {
    expect(getStoredTheme()).toBe("light");
  });

  it("should return the stored light theme", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");

    expect(getStoredTheme()).toBe("light");
  });

  it("should return the stored dark theme", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");

    expect(getStoredTheme()).toBe("dark");
  });

  it("should fall back to light for an invalid theme", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "invalid");

    expect(getStoredTheme()).toBe("light");
  });

  it("should save the selected theme", () => {
    saveTheme("dark");

    expect(
      localStorage.getItem(THEME_STORAGE_KEY)
    ).toBe("dark");

    saveTheme("light");

    expect(
      localStorage.getItem(THEME_STORAGE_KEY)
    ).toBe("light");
  });

  it("should return light when storage cannot be read", () => {
    vi.spyOn(
      Storage.prototype,
      "getItem"
    ).mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    expect(getStoredTheme()).toBe("light");
  });

  it("should not crash when storage cannot be written", () => {
    vi.spyOn(
      Storage.prototype,
      "setItem"
    ).mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    expect(() => saveTheme("dark")).not.toThrow();
  });
});