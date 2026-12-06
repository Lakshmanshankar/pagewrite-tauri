import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@pagewrite/ui";
import { useLayoutStore } from "../features/workspace/layout-store.js";

const SHORTCUTS = [
  { key: "Ctrl / ⌘ + S", description: "Save current document" },
  { key: "Ctrl / ⌘ + O", description: "Open workspace folder" },
  { key: "Ctrl / ⌘ + Shift + N", description: "Create new document" },
  { key: "Ctrl / ⌘ + B", description: "Toggle sidebar" },
  { key: "Ctrl / ⌘ + W", description: "Close active tab" },
  { key: "Ctrl / ⌘ + K", description: "Open command palette" },
  { key: "Alt + A", description: "Add flashcard" },
  { key: "Alt + R", description: "Run flashcards" },
  { key: "Ctrl / ⌘ + /", description: "Show keyboard shortcuts" },
];

export function KeyboardShortcutsModal() {
  const { isShortcutsOpen, setIsShortcutsOpen } = useLayoutStore();

  return (
    <Dialog open={isShortcutsOpen} onOpenChange={setIsShortcutsOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>Quickly navigate and manage notes in Pagewrite</DialogDescription>
        </DialogHeader>

        <div className="space-y-2 pt-2">
          {SHORTCUTS.map((s) => (
            <div key={s.key} className="flex items-center justify-between border-b border-border/50 py-1.5 text-xs">
              <span className="text-muted-foreground">{s.description}</span>
              <kbd className="rounded border border-border bg-muted px-2 py-0.5 font-mono font-medium text-foreground">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
