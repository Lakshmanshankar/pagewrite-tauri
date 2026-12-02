import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@pagewrite/ui";
import { FilePlus2, FolderOpen, FolderPlus } from "lucide-react";
import * as React from "react";
import { type PendingCreate, WorkspaceTree } from "../features/workspace/WorkspaceTree.js";
import { useWorkspace } from "../hooks/useWorkspace.js";

export function Sidebar({ onNewNote: _onNewNote }: { readonly onNewNote?: () => void }) {
  const { activeWorkspace, openWorkspace, isLoading } = useWorkspace();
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
      {/* Unified Workspace & Explorer Header */}
      <div className="flex items-center justify-between gap-2 border-b border-sidebar-border bg-sidebar-background px-2 py-1.5 text-xs text-muted-foreground">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => openWorkspace()}
                disabled={isLoading}
                className="flex min-w-0 flex-1 items-center gap-1.5 rounded px-1.5 py-1 text-left text-xs font-semibold tracking-wide text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                aria-label={
                  activeWorkspace ? `Workspace: ${activeWorkspace.name}. Mount Folder` : "Mount Folder"
                }
              >
                <FolderOpen className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">
                  {activeWorkspace ? activeWorkspace.name : "No Folder Mounted"}
                </span>
              </button>
            </TooltipTrigger>
            <TooltipContent>Mount Folder (Ctrl+O)</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <div className="flex shrink-0 items-center space-x-0.5">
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
