import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@pagewrite/ui";
import { Folder, FolderOpen } from "lucide-react";
import { useWorkspace } from "../../hooks/useWorkspace.js";

export function WorkspaceSelector({ onNewNote: _onNewNote }: { readonly onNewNote?: () => void }) {
  const { activeWorkspace, openWorkspace, isLoading } = useWorkspace();

  return (
    <div className="flex items-center justify-between border-b border-sidebar-border px-3 py-2.5">
      <div className="flex items-center space-x-2 overflow-hidden">
        <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="truncate text-xs font-semibold tracking-wide text-sidebar-foreground">
          {activeWorkspace ? activeWorkspace.name : "No Folder Mounted"}
        </div>
      </div>

      <div className="flex items-center space-x-1">
        <TooltipProvider>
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
            <TooltipContent>Mount Folder (Ctrl+O)</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
