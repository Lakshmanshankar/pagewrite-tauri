import { Button } from "@pagewrite/ui";
import { ChevronLeft, Files, Sparkles } from "lucide-react";
import { useLayoutStore } from "../features/workspace/layout-store.js";
import { WorkspaceSelector } from "../features/workspace/WorkspaceSelector.js";
import { WorkspaceTree } from "../features/workspace/WorkspaceTree.js";

export function Sidebar({ onNewNote }: { readonly onNewNote: () => void }) {
  const { toggleSidebar } = useLayoutStore();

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
      <div className="flex items-center border-b border-sidebar-border bg-sidebar-background px-3 py-1.5 text-xs text-muted-foreground">
        <Files className="h-3.5 w-3.5 mr-1.5" />
        <span className="font-medium text-foreground">Explorer</span>
      </div>

      {/* Workspace Selector */}
      <WorkspaceSelector onNewNote={onNewNote} />

      {/* Workspace Files Tree */}
      <div className="flex-1 overflow-hidden">
        <WorkspaceTree />
      </div>
    </aside>
  );
}
