export const OPTION_LETTERS = "ABCDEFGH";

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

/**
 * Resolves a keyboard shortcut key (1-4 or A-D, case-insensitive) to a 0-based option index.
 * Returns null if the key is not a valid shortcut for the given option count.
 */
export function resolveAnswerShortcut(key: string, optionCount: number): number | null {
  const max = Math.min(4, optionCount);
  if (max <= 0) return null;

  if (key.length === 1 && key >= "1" && key <= "4") {
    const idx = Number(key) - 1;
    return idx < max ? idx : null;
  }

  if (key.length === 1) {
    const upper = key.toUpperCase();
    const letterIdx = OPTION_LETTERS.slice(0, max).indexOf(upper);
    if (letterIdx >= 0) return letterIdx;
  }

  return null;
}

export interface ShortcutHelpItem {
  keys: string;
  description: string;
}

export const SHORTCUT_HELP_ITEMS: readonly ShortcutHelpItem[] = [
  { keys: "1–4 / A–D", description: "Choose an answer option" },
  { keys: "Enter", description: "Go to next question or results" },
  { keys: "?", description: "Open or close keyboard shortcuts" },
  { keys: "Esc", description: "Close this dialog" },
];

export function resolveHelpShortcut(key: string, isOpen: boolean): "open" | "close" | null {
  if (key === "Escape") return isOpen ? "close" : null;
  if (key === "?") return isOpen ? "close" : "open";
  return null;
}
