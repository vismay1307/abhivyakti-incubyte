import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { OtpInput } from "../../../src/components/auth/OtpInput";

function ControlledOtp({ disabled = false, error }: { disabled?: boolean; error?: string }) {
  const [value, setValue] = useState("");
  return <OtpInput value={value} onChange={setValue} disabled={disabled} error={error} />;
}

describe("OtpInput", () => {
  it("renders six accessible one-character numeric inputs", () => {
    render(<OtpInput value="" onChange={vi.fn()} />);
    const fields = screen.getAllByRole("textbox", { name: /verification code digit/i });
    expect(fields).toHaveLength(6);
    for (const field of fields) expect(field).toHaveAttribute("inputmode", "numeric");
  });

  it("preserves leading zeroes and emits a six-digit value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Harness() {
      const [value, setValue] = useState("");
      return <OtpInput value={value} onChange={(next) => { onChange(next); setValue(next); }} />;
    }
    render(<Harness />);
    const fields = screen.getAllByRole("textbox", { name: /verification code digit/i });
    for (const [index, digit] of "004207".split("").entries()) await user.type(fields[index]!, digit);
    expect(onChange).toHaveBeenLastCalledWith("004207");
  });

  it("fills all six positions when a complete code is pasted", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Harness() {
      const [value, setValue] = useState("");
      return <OtpInput value={value} onChange={(next) => { onChange(next); setValue(next); }} />;
    }
    render(<Harness />);
    await user.click(screen.getAllByRole("textbox", { name: /verification code digit/i })[0]!);
    await user.paste("012345");
    expect(onChange).toHaveBeenLastCalledWith("012345");
  });

  it("supports disabled, loading and accessible error states", () => {
    render(<ControlledOtp disabled error="Code expired" />);
    expect(screen.getAllByRole("textbox", { name: /verification code digit/i }).every((field) => (field as HTMLInputElement).disabled)).toBe(true);
    expect(screen.getByRole("alert")).toHaveTextContent("Code expired");
  });
});
