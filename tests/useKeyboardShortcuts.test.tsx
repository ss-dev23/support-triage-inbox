import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useKeyboardShortcuts } from "../src/hooks/useKeyboardShortcuts";

interface TestHarnessProps {
  readonly onSlash: () => void;
  readonly onNext: () => void;
  readonly onEscape: () => void;
}

function ShortcutHarness({ onSlash, onNext, onEscape }: TestHarnessProps) {
  useKeyboardShortcuts([
    { key: "/", handler: onSlash },
    { key: "j", handler: onNext },
    { key: "Escape", allowInInput: true, handler: onEscape },
  ]);

  return (
    <div>
      <input aria-label="Text input" />
      <textarea aria-label="Text area" />
      <div contentEditable="true" aria-label="Editable region" />
    </div>
  );
}

describe("useKeyboardShortcuts", () => {
  it("triggers handlers when focus is outside editable elements", () => {
    const onSlash = vi.fn();
    const onNext = vi.fn();
    const onEscape = vi.fn();

    render(
      <ShortcutHarness onSlash={onSlash} onNext={onNext} onEscape={onEscape} />,
    );

    fireEvent.keyDown(document.body, { key: "/" });
    fireEvent.keyDown(document.body, { key: "j" });
    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(onSlash).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it("does not trigger typing shortcuts inside input, textarea, or contenteditable", () => {
    const onSlash = vi.fn();
    const onNext = vi.fn();
    const onEscape = vi.fn();

    render(
      <ShortcutHarness onSlash={onSlash} onNext={onNext} onEscape={onEscape} />,
    );

    const input = screen.getByLabelText("Text input");
    const textarea = screen.getByLabelText("Text area");
    const editable = screen.getByLabelText("Editable region");

    fireEvent.keyDown(input, { key: "/" });
    fireEvent.keyDown(input, { key: "j" });
    fireEvent.keyDown(textarea, { key: "j" });
    fireEvent.keyDown(editable, { key: "/" });
    fireEvent.keyDown(editable, { key: "j" });

    expect(onSlash).not.toHaveBeenCalled();
    expect(onNext).not.toHaveBeenCalled();

    // Escape explicitly configured with allowInInput: true still fires
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onEscape).toHaveBeenCalledTimes(1);
  });
});
