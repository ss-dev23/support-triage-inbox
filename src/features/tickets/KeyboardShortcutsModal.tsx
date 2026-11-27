import { X } from "lucide-react";
import { useEffect, useRef } from "react";

interface KeyboardShortcutsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const SHORTCUT_ITEMS: ReadonlyArray<{ keys: string; description: string }> = [
  { keys: "/", description: "Focus the ticket search input" },
  { keys: "j", description: "Move ticket selection down" },
  { keys: "k", description: "Move ticket selection up" },
  { keys: "Enter", description: "Open the selected ticket" },
  { keys: "Esc", description: "Clear search focus or close open modal" },
];

export function KeyboardShortcutsModal({
  isOpen,
  onClose,
}: KeyboardShortcutsModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      closeButtonRef.current?.focus();
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-lg"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <h2
            id="shortcuts-modal-title"
            className="text-base font-semibold text-slate-900"
          >
            Keyboard Shortcuts
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts modal"
            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <dl className="mt-4 divide-y divide-slate-100">
          {SHORTCUT_ITEMS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-4 py-2.5 text-sm"
            >
              <dt className="text-slate-700">{item.description}</dt>
              <dd>
                <kbd className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs font-medium text-slate-800">
                  {item.keys}
                </kbd>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
