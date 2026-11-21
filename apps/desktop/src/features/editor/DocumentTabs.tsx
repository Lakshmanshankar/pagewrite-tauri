import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@pagewrite/ui";
import { Columns, Edit3, Eye, X } from "lucide-react";
import { useEditorUIStore } from "./editor-ui-store.js";

export function DocumentTabs() {
  const { openTabs, activeTabPath, setActiveTab, closeTab, viewMode, setViewMode } = useEditorUIStore();

  if (openTabs.length === 0) {
    return (
      <div className="flex h-9 items-center border-b border-border bg-muted/20 px-4 text-xs text-muted-foreground">
        No active documents
      </div>
    );
  }

  return (
    <div className="flex h-9 items-center justify-between border-b border-border bg-muted/20 px-2">
      <div className="flex items-center space-x-1 overflow-x-auto no-scrollbar">
        {openTabs.map((tab) => {
          const isActive = tab.path === activeTabPath;
          return (
            <div
              key={tab.path}
              onClick={() => setActiveTab(tab.path)}
              className={`group flex items-center space-x-1.5 rounded-t px-2.5 py-1 text-xs cursor-pointer select-none transition-colors border-b-2 ${
                isActive
                  ? "bg-background text-foreground border-primary font-medium"
                  : "text-muted-foreground hover:bg-muted/60 border-transparent"
              }`}
            >
              <span className="truncate max-w-[140px]">{tab.title}</span>
              {tab.isDirty && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.path);
                }}
                className="opacity-0 group-hover:opacity-100 hover:text-destructive p-0.5 rounded transition-opacity"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}
      </div>

      {/* View Mode Toggle */}
      <div className="flex items-center space-x-1 pl-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={viewMode === "editor" ? "secondary" : "ghost"}
                size="iconSm"
                onClick={() => setViewMode("editor")}
                className="h-6 w-6"
              >
                <Edit3 className="h-3 w-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Editor Only</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={viewMode === "split" ? "secondary" : "ghost"}
                size="iconSm"
                onClick={() => setViewMode("split")}
                className="h-6 w-6"
              >
                <Columns className="h-3 w-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Split View</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={viewMode === "preview" ? "secondary" : "ghost"}
                size="iconSm"
                onClick={() => setViewMode("preview")}
                className="h-6 w-6"
              >
                <Eye className="h-3 w-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Preview Only</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
