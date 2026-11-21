import { PlatformProvider } from "../providers/PlatformProvider.js";
import { QueryClientProvider } from "../providers/QueryClientProvider.js";
import { ThemeProvider } from "../providers/ThemeProvider.js";

export function App() {
  return (
    <PlatformProvider>
      <QueryClientProvider>
        <ThemeProvider defaultTheme="system">
          <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
            <h1 className="text-2xl font-medium">hello world</h1>
          </div>
        </ThemeProvider>
      </QueryClientProvider>
    </PlatformProvider>
  );
}
