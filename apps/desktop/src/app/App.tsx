import { PlatformProvider } from "../providers/PlatformProvider.js";
import { QueryClientProvider } from "../providers/QueryClientProvider.js";
import { ThemeProvider } from "../providers/ThemeProvider.js";
import { AppShell } from "./AppShell.js";

export function App() {
  return (
    <PlatformProvider>
      <QueryClientProvider>
        <ThemeProvider defaultTheme="system">
          <AppShell />
        </ThemeProvider>
      </QueryClientProvider>
    </PlatformProvider>
  );
}
