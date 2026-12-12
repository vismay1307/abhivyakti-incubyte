import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";

import {
  beforeAll,
  afterEach,
  afterAll,
} from "vitest";

import { server } from "./mocks/server";

// Start intercepting network requests
// before running tests.
beforeAll(() => {
  server.listen();
});

// Clean up after every test.
afterEach(() => {
  cleanup();

  server.resetHandlers();

  localStorage.clear();

  sessionStorage.clear();
  document.documentElement.classList.remove("dark");

document.documentElement.style.removeProperty(
  "color-scheme"
);
});

// Stop intercepting requests
// after the test suite completes.
afterAll(() => {
  server.close();
});