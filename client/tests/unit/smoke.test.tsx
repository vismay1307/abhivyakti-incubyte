import { useState } from "react";

import {
  describe,
  expect,
  it,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

describe("Frontend Testing Environment", () => {
  it("should support basic assertions", () => {
    expect(2 + 3).toBe(5);
  });

  it("should render a React component", () => {
    render(
      <h1>Abhivyakti</h1>
    );

    expect(
      screen.getByRole("heading", {
        name: "Abhivyakti",
      })
    ).toBeInTheDocument();
  });

  it("should support user interactions", async () => {
    const user = userEvent.setup();

    function Counter() {
      const [count, setCount] = useState(0);

      return (
        <div>
          <p>Count: {count}</p>

          <button
            onClick={() => setCount(count + 1)}
          >
            Increment
          </button>
        </div>
      );
    }

    render(<Counter />);

    expect(
      screen.getByText("Count: 0")
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Increment",
      })
    );

    expect(
      screen.getByText("Count: 1")
    ).toBeInTheDocument();
  });

  it("should support browser localStorage", () => {
    localStorage.setItem(
      "theme",
      "dark"
    );

    expect(
      localStorage.getItem("theme")
    ).toBe("dark");
  });

  it("should isolate localStorage between tests", () => {
    expect(
      localStorage.getItem("theme")
    ).toBeNull();
  });
});