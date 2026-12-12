import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";

import {
  beforeAll,
  beforeEach,
  afterEach,
  afterAll,
} from "vitest";

import { server } from "./mocks/server";

// Start intercepting network requests
// before running tests.
beforeAll(() => {
  server.listen();
});

// Native HTML dialog support for jsdom.
beforeEach(() => {
  Object.defineProperty(
    HTMLDialogElement.prototype,
    "showModal",
    {
      configurable: true,
      writable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    }
  );

  Object.defineProperty(
    HTMLDialogElement.prototype,
    "close",
    {
      configurable: true,
      writable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute("open");
      },
    }
  );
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

// Stop intercepting network requests
// after all tests are completed.
afterAll(() => {
  server.close();
});