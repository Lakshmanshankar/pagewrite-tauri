import type { ReactNode } from "react";
import { Text } from "./text.js";

export function Lead({ children }: { children: ReactNode }) {
  return <Text variant="lead">{children}</Text>;
}

export function Large({ children }: { children: ReactNode }) {
  return <Text variant="large">{children}</Text>;
}

export function Small({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Text variant="small" as="small" className={className}>
      {children}
    </Text>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text variant="muted">{children}</Text>;
}
