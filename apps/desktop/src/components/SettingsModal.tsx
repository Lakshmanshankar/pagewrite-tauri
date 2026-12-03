import type { ThemeMode } from "@pagewrite/core";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@pagewrite/ui";
import { Keyboard } from "lucide-react";
import { useLayoutStore } from "../features/workspace/layout-store.js";
import { useTheme } from "../providers/ThemeProvider.js";

/**
 * Application settings dialog containing the theme menu and keyboard shortcuts access.
 */
export function SettingsModal() {
  const { isSettingsOpen, setIsSettingsOpen, setIsShortcutsOpen } = useLayoutStore();
  const { theme, setTheme } = useTheme();

  return (
    <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>Configure appearance and preferences for Pagewrite</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Theme Menu */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-sm font-medium text-foreground">Theme</div>
              <div className="text-xs text-muted-foreground">Choose the application color appearance</div>
            </div>
            <Select value={theme} onValueChange={(value) => setTheme(value as ThemeMode)}>
              <SelectTrigger className="w-32 h-8 text-xs" aria-label="Theme">
                <SelectValue placeholder="Select theme" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="system">System</SelectItem>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Keyboard Shortcuts */}
          <div className="flex items-center justify-between gap-4 border-t border-border/50 pt-4">
            <div className="space-y-0.5">
              <div className="text-sm font-medium text-foreground">Keyboard Shortcuts</div>
              <div className="text-xs text-muted-foreground">View available editor and workspace shortcuts</div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => {
                setIsSettingsOpen(false);
                setIsShortcutsOpen(true);
              }}
            >
              <Keyboard className="mr-1.5 h-3.5 w-3.5" />
              View
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
