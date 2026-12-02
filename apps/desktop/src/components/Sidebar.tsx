import { Button } from "@pagewrite/ui";
import { ChevronLeft, FilePlus2, Files, FolderPlus, Sparkles } from "lucide-react";
import * as React from "react";
import { useLayoutStore } from "../features/workspace/layout-store.js";
import { useWorkspaceStore } from "../features/workspace/workspace-store.js";
import { WorkspaceSelector } from "../features/workspace/WorkspaceSelector.js";
import { type PendingCreate, WorkspaceTree } from "../features/workspace/WorkspaceTree.js";

export function Sidebar({ onNewNote }: { readonly onNewNote?: () => void }) {
  const { toggleSidebar } = useLayoutStore();
  const { activeWorkspace } = useWorkspaceStore();
  const [expandedPaths, setExpandedPaths] = React.useState<Record<string, boolean>>({});
  const [pendingCreate, setPendingCreate] = React.useState<PendingCreate | null>(null);

  const toggleFolder = React.useCallback((path: string) => {
    setExpandedPaths((prev) => ({
      ...prev,
      [path]: !prev[path],
    }));
  }, []);

  const startInlineCreate = React.useCallback(
    (mode: "file" | "folder", parentDir?: string) => {
      const target = parentDir || activeWorkspace?.rootPath;
      if (!target) return;
      if (target !== activeWorkspace?.rootPath) {
        setExpandedPaths((prev) => ({
          ...prev,
          [target]: true,
        }));
      }
      setPendingCreate({ mode, parentDir: target });
    },
    [activeWorkspace?.rootPath],
  );

  return (
    <aside className="flex h-full w-full flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border select-none">
      {/* Brand Header */}
      <div className="flex h-10 items-center justify-between border-b border-sidebar-border px-3">
        <div className="flex items-center space-x-2">
          <div className="flex h-5 w-5 items-center justify-center rounded bg-primary text-primary-foreground font-bold text-xs shadow-sm">
            <Sparkles className="h-3 w-3" />
          </div>
          <span className="text-xs font-bold tracking-tight text-foreground">Pagewrite</span>
        </div>

        <Button
          variant="ghost"
          size="iconSm"
          onClick={toggleSidebar}
          className="h-6 w-6 text-muted-foreground hover:text-foreground"
          title="Collapse sidebar (Ctrl+B)"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-sidebar-border bg-sidebar-background px-3 py-1.5 text-xs text-muted-foreground">
        <div className="flex items-center">
          <Files className="h-3.5 w-3.5 mr-1.5" />
          <span className="font-medium text-foreground">Explorer</span>
        </div>
        <div className="flex items-center space-x-0.5">
          <Button
            variant="ghost"
            size="iconSm"
            onClick={() => startInlineCreate("file")}
            disabled={!activeWorkspace}
            className="h-6 w-6 text-muted-foreground hover:text-foreground"
            title="New File"
            aria-label="New File"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            onClick={() => startInlineCreate("folder")}
            disabled={!activeWorkspace}
            className="h-6 w-6 text-muted-foreground hover:text-foreground"
            title="New Folder"
            aria-label="New Folder"
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Workspace Selector */}
      <WorkspaceSelector onNewNote={onNewNote} />

      {/* Workspace Files Tree */}
      <div className="flex-1 overflow-hidden">
        <WorkspaceTree
          expandedPaths={expandedPaths}
          onToggleFolder={toggleFolder}
          onCreateInFolder={startInlineCreate}
          pendingCreate={pendingCreate}
          onCancelCreate={() => setPendingCreate(null)}
        />
      </div>
    </aside>
  );
}
