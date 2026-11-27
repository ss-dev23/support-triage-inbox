import { useEffect, useRef } from "react";

export interface KeyboardShortcut {
  readonly key: string;
  readonly handler: (event: KeyboardEvent) => void;
  readonly enabled?: boolean;
  readonly allowInInput?: boolean;
  readonly ignoreInteractiveElements?: boolean;
  readonly preventDefault?: boolean;
}

export interface UseKeyboardShortcutsOptions {
  readonly enabled?: boolean;
}

export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }

  const tagName = target.tagName.toUpperCase();
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return true;
  }

  if (target instanceof HTMLElement && target.isContentEditable) {
    return true;
  }

  const contentEditableAttr = target.getAttribute("contenteditable");
  if (contentEditableAttr === "true" || contentEditableAttr === "") {
    return true;
  }

  return (
    target.closest('[contenteditable="true"], [contenteditable=""]') !== null
  );
}

function isInteractiveControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }

  const tagName = target.tagName.toUpperCase();
  return tagName === "BUTTON" || tagName === "A" || tagName === "SUMMARY";
}

export function useKeyboardShortcuts(
  shortcuts: readonly KeyboardShortcut[],
  options: UseKeyboardShortcutsOptions = {},
): void {
  const { enabled = true } = options;
  const shortcutsRef = useRef<readonly KeyboardShortcut[]>(shortcuts);

  useEffect(() => {
    shortcutsRef.current = shortcuts;
  }, [shortcuts]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const eventKey = event.key.toLowerCase();
      const editableTarget = isEditableElement(event.target);
      const interactiveTarget = isInteractiveControl(event.target);

      for (const shortcut of shortcutsRef.current) {
        if (shortcut.enabled === false) {
          continue;
        }

        if (shortcut.key.toLowerCase() !== eventKey) {
          continue;
        }

        if (editableTarget && !shortcut.allowInInput) {
          continue;
        }

        if (interactiveTarget && shortcut.ignoreInteractiveElements) {
          continue;
        }

        if (shortcut.preventDefault !== false) {
          event.preventDefault();
        }

        shortcut.handler(event);
        break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [enabled]);
}
