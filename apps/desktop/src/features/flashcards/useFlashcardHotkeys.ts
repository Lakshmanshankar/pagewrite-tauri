import { useHotkeys } from "@tanstack/react-hotkeys";

export interface UseFlashcardHotkeysOptions {
  onToggleAdd: (selectedText: string) => void;
  onToggleRun: () => void;
  onToggleCommandPalette: (selectedText: string) => void;
}

function getSelectedText(): string {
  if (typeof window === "undefined") return "";
  return window.getSelection()?.toString().trim() ?? "";
}

export function useFlashcardHotkeys({ onToggleAdd, onToggleRun, onToggleCommandPalette }: UseFlashcardHotkeysOptions) {
  useHotkeys([
    {
      hotkey: "Alt+A",
      callback: (event) => {
        event.preventDefault();
        onToggleAdd(getSelectedText());
      },
      options: { ignoreInputs: false, preventDefault: true, stopPropagation: true, capture: true },
    },
    {
      hotkey: "Alt+R",
      callback: (event) => {
        event.preventDefault();
        onToggleRun();
      },
      options: { ignoreInputs: false, preventDefault: true, stopPropagation: true, capture: true },
    },
    {
      hotkey: "Mod+K",
      callback: (event) => {
        event.preventDefault();
        onToggleCommandPalette(getSelectedText());
      },
      options: { ignoreInputs: false, preventDefault: true, stopPropagation: true, capture: true },
    },
  ]);
}
