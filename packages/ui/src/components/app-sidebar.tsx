import { Button } from "@pagewrite/ui/components/ui/button";
import { cn } from "@pagewrite/ui/lib/utils";
import { PanelLeft } from "lucide-react";
import type * as React from "react";

export type AppSidebarProps = {
  className?: string;
  fileExplorerSlot?: React.ReactNode;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  profileSlot?: React.ReactNode;
  siteMenuSlot?: React.ReactNode;
};

export function AppSidebar({
  className,
  fileExplorerSlot,
  onOpenChange,
  open = true,
  profileSlot,
  siteMenuSlot,
}: AppSidebarProps) {
  if (!open) {
    return null;
  }

  return (
    <aside className={cn(`sticky top-0 flex h-svh w-[var(--app-sidebar-width)] flex-col bg-sidebar`, className)}>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className={cn("flex items-center gap-2 border-b border-border px-4 py-3", !siteMenuSlot && "justify-end")}>
          {siteMenuSlot ? <div className="min-w-0 flex-1">{siteMenuSlot}</div> : null}
          <Button
            variant="outline"
            size="icon"
            className="size-9 shrink-0 rounded-lg border-border/60 bg-background/90 shadow-sm backdrop-blur-sm"
            onClick={() => onOpenChange?.(false)}
            aria-label="Close sidebar"
          >
            <PanelLeft className="size-4" />
          </Button>
        </div>

        {fileExplorerSlot ? <div className="min-h-0 flex-1 overflow-hidden pl-4 py-4">{fileExplorerSlot}</div> : null}

        {profileSlot ? <div className="mt-auto border-t border-border px-4 py-3">{profileSlot}</div> : null}
      </div>
    </aside>
  );
}
