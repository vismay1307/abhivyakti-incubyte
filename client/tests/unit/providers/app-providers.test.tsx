import { describe, expect, it } from "vitest";

import {
  render,
  screen,
  renderHook,
} from "@testing-library/react";

import { useQueryClient } from "@tanstack/react-query";

import { AppProviders } from "../../../src/providers/AppProviders";

describe("AppProviders", () => {
  it("should render its children", () => {
    render(
      <AppProviders>
        <h1>Abhivyakti</h1>
      </AppProviders>
    );

    expect(
      screen.getByRole("heading", {
        name: "Abhivyakti",
      })
    ).toBeInTheDocument();
  });

  it("should provide a QueryClient", () => {
    const { result } = renderHook(
      () => useQueryClient(),
      { wrapper: AppProviders }
    );

    expect(result.current).toBeDefined();
  });

  it("should configure a default stale time of 30 seconds", () => {
    const { result } = renderHook(
      () => useQueryClient(),
      { wrapper: AppProviders }
    );

    expect(
      result.current.getDefaultOptions().queries?.staleTime
    ).toBe(30000);
  });

  it("should disable automatic query retries", () => {
    const { result } = renderHook(
      () => useQueryClient(),
      { wrapper: AppProviders }
    );

    expect(
      result.current.getDefaultOptions().queries?.retry
    ).toBe(false);
  });

  it("should disable automatic mutation retries", () => {
    const { result } = renderHook(
      () => useQueryClient(),
      { wrapper: AppProviders }
    );

    expect(
      result.current.getDefaultOptions().mutations?.retry
    ).toBe(false);
  });

  it("should preserve the QueryClient across re-renders", () => {
    const { result, rerender } = renderHook(
      () => useQueryClient(),
      { wrapper: AppProviders }
    );

    const initialClient = result.current;

    rerender();

    expect(result.current).toBe(initialClient);
  });
});