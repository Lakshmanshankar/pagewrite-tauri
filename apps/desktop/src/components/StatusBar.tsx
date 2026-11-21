import { Button } from "@pagewrite/ui";
import { Check, Globe, HelpCircle, Laptop, Loader2 } from "lucide-react";
import { useEditorUIStore } from "../features/editor/editor-ui-store.js";
import { useLayoutStore } from "../features/workspace/layout-store.js";
import { usePlatform } from "../providers/PlatformProvider.js";
import { ThemeToggle } from "./ThemeToggle.js";

export function StatusBar() {
  const { activeTabPath, openTabs, isSaving } = useEditorUIStore();
  const { capabilities } = usePlatform();
  const { setIsShortcutsOpen, isShortcutsOpen } = useLayoutStore();

  const currentTab = openTabs.find((t) => t.path === activeTabPath);

  return (
    <footer className="flex h-6 w-full items-center justify-between border-t border-border bg-muted/40 px-3 text-[11px] text-muted-foreground select-none">
      <div className="flex items-center space-x-3 overflow-hidden">
        {/* Platform Indicator */}
        <div className="flex items-center space-x-1 font-medium">
          {capabilities.isDesktop ? (
            <>
              <Laptop className="h-3 w-3 text-emerald-500" />
              <span>Tauri 2 Native</span>
            </>
          ) : (
            <>
              <Globe className="h-3 w-3 text-blue-500" />
              <span>Browser Sandbox</span>
            </>
          )}
        </div>

        <span className="text-border">|</span>

        {/* Active file path */}
        <div className="truncate max-w-[400px]">{activeTabPath || "No active document"}</div>
      </div>

      <div className="flex items-center space-x-3">
        {/* Save Status */}
        {currentTab && (
          <div className="flex items-center space-x-1">
            {isSaving ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
                <span>Saving...</span>
              </>
            ) : currentTab.isDirty ? (
              <span className="text-amber-500">Unsaved changes</span>
            ) : (
              <>
                <Check className="h-3 w-3 text-emerald-500" />
                <span>Saved</span>
              </>
            )}
          </div>
        )}

        <span className="text-border">|</span>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Shortcuts Help */}
        <Button
          variant="ghost"
          size="iconSm"
          onClick={() => setIsShortcutsOpen(!isShortcutsOpen)}
          className="h-5 w-5 text-muted-foreground hover:text-foreground"
          title="Keyboard Shortcuts (Ctrl+/)"
        >
          <HelpCircle className="h-3 w-3" />
        </Button>
      </div>
    </footer>
  );
}
