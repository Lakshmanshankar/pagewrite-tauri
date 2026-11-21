import { Editor } from "@pagewrite/editor";
import { StatusBar } from "../components/StatusBar.js";
import { PlatformProvider } from "../providers/PlatformProvider.js";
import { QueryClientProvider } from "../providers/QueryClientProvider.js";
import { ThemeProvider } from "../providers/ThemeProvider.js";

export function App() {
  return (
    <PlatformProvider>
      <QueryClientProvider>
        <ThemeProvider defaultTheme="system">
          <div className="flex h-screen flex-col bg-background text-foreground">
            <main className="flex-1 overflow-y-auto">
              <Editor />
            </main>
            <StatusBar />
          </div>
        </ThemeProvider>
      </QueryClientProvider>
    </PlatformProvider>
  );
}
