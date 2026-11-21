import * as React from "react";
import { useEditorUIStore } from "../features/editor/editor-ui-store.js";
import { useLayoutStore } from "../features/workspace/layout-store.js";

interface ShortcutHandlers {
  onSave?: () => void;
  onOpenWorkspace?: () => void;
  onNewNote?: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers = {}) {
  const { toggleSidebar, setIsShortcutsOpen, isShortcutsOpen } = useLayoutStore();
  const { activeTabPath, closeTab } = useEditorUIStore();

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isMod = event.metaKey || event.ctrlKey;

      if (isMod && event.key.toLowerCase() === "s") {
        event.preventDefault();
        handlers.onSave?.();
      } else if (isMod && event.key.toLowerCase() === "o") {
        event.preventDefault();
        handlers.onOpenWorkspace?.();
      } else if (isMod && event.key.toLowerCase() === "b") {
        event.preventDefault();
        toggleSidebar();
      } else if (isMod && event.key.toLowerCase() === "w") {
        event.preventDefault();
        if (activeTabPath) {
          closeTab(activeTabPath);
        }
      } else if (isMod && (event.key === "/" || event.key === "?")) {
        event.preventDefault();
        setIsShortcutsOpen(!isShortcutsOpen);
      } else if (isMod && event.shiftKey && event.key.toLowerCase() === "n") {
        event.preventDefault();
        handlers.onNewNote?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlers, toggleSidebar, activeTabPath, closeTab, setIsShortcutsOpen, isShortcutsOpen]);
}
