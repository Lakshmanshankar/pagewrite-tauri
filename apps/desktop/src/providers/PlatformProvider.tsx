import { getPlatform, type IPlatform, initializePlatform } from "@pagewrite/platform";
import * as React from "react";

const PlatformContext = React.createContext<IPlatform | null>(null);

export function PlatformProvider({
  children,
  initialPlatform,
}: {
  readonly children: React.ReactNode;
  readonly initialPlatform?: IPlatform;
}) {
  const platform = React.useMemo(() => {
    return initialPlatform || getPlatform() || initializePlatform();
  }, [initialPlatform]);

  return <PlatformContext.Provider value={platform}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): IPlatform {
  const ctx = React.useContext(PlatformContext);
  if (!ctx) {
    return getPlatform();
  }
  return ctx;
}
