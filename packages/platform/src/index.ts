import { createBrowserPlatform } from "./browser.js";
import { createDesktopPlatform } from "./desktop.js";
import type { IPlatform } from "./interfaces.js";

export * from "./browser.js";
export * from "./desktop.js";
export * from "./interfaces.js";

export function isTauriEnvironment(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    // Tauri 2 injects __TAURI_INTERNALS__ into window
    (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ ||
      (window as unknown as { __TAURI__?: unknown }).__TAURI__,
  );
}

let activePlatform: IPlatform | null = null;

export function initializePlatform(customPlatform?: IPlatform): IPlatform {
  if (customPlatform) {
    activePlatform = customPlatform;
    return activePlatform;
  }

  if (isTauriEnvironment()) {
    activePlatform = createDesktopPlatform();
  } else {
    activePlatform = createBrowserPlatform();
  }

  return activePlatform;
}

export function getPlatform(): IPlatform {
  if (!activePlatform) {
    return initializePlatform();
  }
  return activePlatform;
}

export async function openExternalUrl(url: string): Promise<void> {
  await getPlatform().opener.openUrl(url);
}
