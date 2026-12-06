import { Button } from "@pagewrite/ui";
import { ChevronRight } from "lucide-react";
import * as React from "react";
import { KeyboardShortcutsModal } from "../components/KeyboardShortcutsModal.js";
import { ResizableSidebar } from "../components/ResizableSidebar.js";
import { SettingsModal } from "../components/SettingsModal.js";
import { TitleBar } from "../components/TitleBar.js";
import { CsvBoard } from "../features/csv-viewer/components/CsvBoard.js";
import { DocumentTabs } from "../features/editor/DocumentTabs.js";
import { EditorContainer } from "../features/editor/EditorContainer.js";
import { SqlBoard } from "../features/sql-workspace/components/SqlBoard.js";
import { useLayoutStore } from "../features/workspace/layout-store.js";
import { NewDocumentModal } from "../features/workspace/NewDocumentModal.js";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts.js";
import { useWorkspace } from "../hooks/useWorkspace.js";

export function AppShell() {
  const { activeBoard, sidebarOpen, toggleSidebar } = useLayoutStore();
  const { openWorkspace } = useWorkspace();
  const saveTriggerRef = React.useRef<(() => Promise<void>) | null>(null);
  const [isNewDocOpen, setIsNewDocOpen] = React.useState<boolean>(false);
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
          {activeBoard === "csv" ? (
            <CsvBoard />
          ) : activeBoard === "sql" ? (
            <SqlBoard />
          ) : (
            <>
              <DocumentTabs onSave={handleSave} />
              <div className="flex-1 overflow-hidden">
                <EditorContainer
                  onSaveTrigger={(saveFn) => {
                    saveTriggerRef.current = saveFn;
                  }}
                />
              </div>
            </>
          )}
        </main>
      </div>

      <NewDocumentModal open={isNewDocOpen} onOpenChange={setIsNewDocOpen} />
      <SettingsModal />
      <KeyboardShortcutsModal />
    </div>
  );
}
