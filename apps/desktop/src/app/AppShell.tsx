import { Button } from "@pagewrite/ui";
import { ChevronRight } from "lucide-react";
import * as React from "react";
import { CommandPalette } from "../components/CommandPalette.js";
import { KeyboardShortcutsModal } from "../components/KeyboardShortcutsModal.js";
import { ResizableSidebar } from "../components/ResizableSidebar.js";
import { SettingsModal } from "../components/SettingsModal.js";
import { TitleBar } from "../components/TitleBar.js";
import { DocumentTabs } from "../features/editor/DocumentTabs.js";
import { EditorContainer } from "../features/editor/EditorContainer.js";
import { AddFlashcardDialog } from "../features/flashcards/AddFlashcardDialog.js";
import { RunFlashcardsDialog } from "../features/flashcards/RunFlashcardsDialog.js";
import { useFlashcardHotkeys } from "../features/flashcards/useFlashcardHotkeys.js";
import { useWorkspaceFlashcardsSync } from "../features/flashcards/useWorkspaceFlashcardsSync.js";
import { useLayoutStore } from "../features/workspace/layout-store.js";
import { NewDocumentModal } from "../features/workspace/NewDocumentModal.js";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts.js";
import { useWorkspace } from "../hooks/useWorkspace.js";

export function AppShell() {
  const { sidebarOpen, toggleSidebar, setIsShortcutsOpen } = useLayoutStore();
  const { openWorkspace } = useWorkspace();
  const saveTriggerRef = React.useRef<(() => Promise<void>) | null>(null);
  const [isNewDocOpen, setIsNewDocOpen] = React.useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = React.useState<boolean>(false);
  const [isAddFlashcardOpen, setIsAddFlashcardOpen] = React.useState<boolean>(false);
  const [isRunFlashcardsOpen, setIsRunFlashcardsOpen] = React.useState<boolean>(false);
  const [flashcardPrefill, setFlashcardPrefill] = React.useState<string>("");
  const handleSave = React.useCallback(() => {
    if (saveTriggerRef.current) {
      void saveTriggerRef.current();
    }
  }, []);

  // Register global shortcuts
  useKeyboardShortcuts({
    onSave: handleSave,
    onOpenWorkspace: () => {
      openWorkspace();
    },
  });

  useWorkspaceFlashcardsSync();

  useFlashcardHotkeys({
    onToggleAdd: (selectedText) => {
      setIsCommandPaletteOpen(false);
      setIsRunFlashcardsOpen(false);
      setIsAddFlashcardOpen((prev) => {
        if (!prev) {
          setFlashcardPrefill(selectedText);
        }
        return !prev;
      });
    },
    onToggleRun: () => {
      setIsCommandPaletteOpen(false);
      setIsAddFlashcardOpen(false);
      setIsRunFlashcardsOpen((prev) => !prev);
    },
    onToggleCommandPalette: (selectedText) => {
      setFlashcardPrefill(selectedText);
      setIsCommandPaletteOpen((prev) => !prev);
    },
  });

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground font-sans antialiased">
      {/* Custom App Header */}
      <TitleBar />

      <div className="flex flex-1 overflow-hidden">
        {/* Resizable Sidebar */}
        <ResizableSidebar />

        {/* Collapsed Sidebar Toggle Button */}
        {!sidebarOpen && (
          <div className="border-r border-border bg-sidebar p-1">
            <Button
              variant="ghost"
              size="iconSm"
              onClick={toggleSidebar}
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              title="Expand sidebar (Ctrl+B)"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Main Workspace Area */}
        <main className="flex flex-1 flex-col overflow-hidden">
          <DocumentTabs onSave={handleSave} />
          <div className="flex-1 overflow-hidden">
            <EditorContainer
              onSaveTrigger={(saveFn) => {
                saveTriggerRef.current = saveFn;
              }}
            />
          </div>
        </main>
      </div>

      <CommandPalette
        open={isCommandPaletteOpen}
        onOpenChange={setIsCommandPaletteOpen}
        onAddFlashcard={() => setIsAddFlashcardOpen(true)}
        onRunFlashcards={() => setIsRunFlashcardsOpen(true)}
        onSave={handleSave}
        onOpenWorkspace={() => {
          void openWorkspace();
        }}
        onToggleSidebar={toggleSidebar}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />
      <NewDocumentModal open={isNewDocOpen} onOpenChange={setIsNewDocOpen} />
      <AddFlashcardDialog
        open={isAddFlashcardOpen}
        onOpenChange={setIsAddFlashcardOpen}
        initialQuestion={flashcardPrefill}
      />
      <RunFlashcardsDialog open={isRunFlashcardsOpen} onOpenChange={setIsRunFlashcardsOpen} />
      <SettingsModal />
      <KeyboardShortcutsModal />
    </div>
  );
}
