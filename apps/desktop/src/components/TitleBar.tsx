import { getCurrentWindow } from "@tauri-apps/api/window";
import { Copy, Database, FileSpreadsheet, FileText, Minus, Settings, Square, X } from "lucide-react";
import * as React from "react";
import pagewriteLogo from "../assets/pagewrite.svg";
import pagewriteDarkLogo from "../assets/pagewrite-dark.svg";
import { type AppBoard, useLayoutStore } from "../features/workspace/layout-store.js";
import { usePlatform } from "../providers/PlatformProvider.js";

/**
 * Custom desktop window titlebar with Pagewrite brand logo, drag region,
 * and custom minimize, maximize/restore, and close controls.
 */
export function TitleBar() {
  const { capabilities } = usePlatform();
  const { activeBoard, setActiveBoard, setIsSettingsOpen } = useLayoutStore();
  const [isMaximized, setIsMaximized] = React.useState(false);

  React.useEffect(() => {
    if (!capabilities.isDesktop) return;

    const appWindow = getCurrentWindow();
    let unlisten: (() => void) | undefined;
    let mounted = true;

    void appWindow
      .isMaximized()
      .then((maximized) => {
        if (mounted) setIsMaximized(maximized);
      })
      .catch(() => {});

    void appWindow
      .onResized(() => {
        void appWindow
          .isMaximized()
          .then((maximized) => {
            if (mounted) setIsMaximized(maximized);
          })
          .catch(() => {});
      })
      .then((fn) => {
        if (mounted) {
          unlisten = fn;
        } else {
          fn();
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
      unlisten?.();
    };
  }, [capabilities.isDesktop]);

  const handleMinimize = React.useCallback(() => {
    if (!capabilities.isDesktop) return;
    void getCurrentWindow().minimize();
  }, [capabilities.isDesktop]);

  const handleToggleMaximize = React.useCallback(() => {
    if (!capabilities.isDesktop) return;
    void getCurrentWindow().toggleMaximize();
  }, [capabilities.isDesktop]);

  const handleClose = React.useCallback(() => {
    if (!capabilities.isDesktop) return;
    void getCurrentWindow().close();
  }, [capabilities.isDesktop]);

  return (
    <header className="flex h-9 w-full shrink-0 items-center justify-between border-b border-border bg-sidebar select-none">
      {/* Brand Logo & Drag Region */}
      <div
        data-tauri-drag-region
        className="flex h-full flex-1 items-center px-3"
        onDoubleClick={handleToggleMaximize}
      >
        <img
          src={pagewriteLogo}
          alt="Pagewrite"
          className="pointer-events-none h-5 w-auto dark:hidden"
        />
        <img
          src={pagewriteDarkLogo}
          alt="Pagewrite"
          className="pointer-events-none hidden h-5 w-auto dark:block"
        />

        {/* Board Switcher */}
        <nav
          aria-label="Workspace mode"
          className="ml-4 flex items-center rounded-md border border-border bg-muted/40 p-0.5"
        >
          {(
            [
              { id: "notes", label: "Notes", icon: FileText },
              { id: "csv", label: "CSV Board", icon: FileSpreadsheet },
              { id: "sql", label: "SQL Board", icon: Database },
            ] as const satisfies readonly { id: AppBoard; label: string; icon: typeof FileText }[]
          ).map((item) => {
            const Icon = item.icon;
            const isActive = activeBoard === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveBoard(item.id)}
                className={`flex items-center gap-1.5 rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Settings & Custom Window Controls */}
      <div className="flex h-full items-center">
        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="flex h-full w-10 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          title="Settings"
          aria-label="Open settings"
        >
          <Settings className="h-3.5 w-3.5" />
        </button>

        {capabilities.isDesktop && (
          <>
            <button
              type="button"
              onClick={handleMinimize}
              className="flex h-full w-11 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="Minimize"
              aria-label="Minimize window"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleToggleMaximize}
              className="flex h-full w-11 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title={isMaximized ? "Restore" : "Maximize"}
              aria-label={isMaximized ? "Restore window" : "Maximize window"}
            >
              {isMaximized ? <Copy className="h-3 w-3" /> : <Square className="h-3 w-3" />}
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="flex h-full w-11 items-center justify-center text-muted-foreground transition-colors hover:bg-destructive hover:text-destructive-foreground"
              title="Close"
              aria-label="Close window"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </header>
  );
}
