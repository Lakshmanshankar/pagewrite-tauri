import { Button } from "@pagewrite/ui";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../providers/ThemeProvider.js";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="iconSm"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="h-6 w-6 text-muted-foreground hover:text-foreground"
      title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`}
    >
      {resolvedTheme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
    </Button>
  );
}
