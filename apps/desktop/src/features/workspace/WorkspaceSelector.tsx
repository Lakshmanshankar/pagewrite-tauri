import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@pagewrite/ui";
import { Folder, FolderOpen, Plus } from "lucide-react";
import { useWorkspace } from "../../hooks/useWorkspace.js";

export function WorkspaceSelector({ onNewNote }: { readonly onNewNote: () => void }) {
  const { activeWorkspace, openWorkspace, isLoading } = useWorkspace();

  return (
    <div className="flex items-center justify-between border-b border-sidebar-border px-3 py-2.5">
      <div className="flex items-center space-x-2 overflow-hidden">
        <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="truncate text-xs font-semibold tracking-wide text-sidebar-foreground">
          {activeWorkspace ? activeWorkspace.name : "No Workspace"}
        </div>
      </div>

      <div className="flex items-center space-x-1">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="iconSm"
                onClick={onNewNote}
                disabled={!activeWorkspace}
                className="h-6 w-6 text-muted-foreground hover:text-foreground"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>New Document (Ctrl+Shift+N)</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="iconSm"
                onClick={() => openWorkspace()}
                disabled={isLoading}
                className="h-6 w-6 text-muted-foreground hover:text-foreground"
              >
                <FolderOpen className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Open Workspace (Ctrl+O)</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
