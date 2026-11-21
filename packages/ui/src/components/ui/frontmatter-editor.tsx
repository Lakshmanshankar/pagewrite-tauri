import { cn } from "@pagewrite/ui/lib/utils";
import type { ReactNode } from "react";

export type FrontmatterEditorProps = {
  className?: string;
  children: ReactNode;
};

export function FrontmatterEditor({ className, children }: FrontmatterEditorProps) {
  return (
    <div className={cn("rounded-md border border-border bg-background/70 divide-y divide-border shadow-sm", className)}>
      {children}
    </div>
  );
}

export type FrontmatterRowProps = {
  label: string;
  description?: string;
  className?: string;
  children: ReactNode;
};

export function FrontmatterRow({ label, description, className, children }: FrontmatterRowProps) {
  return (
    <div className={cn("grid gap-1 px-3 py-2 sm:grid-cols-3 sm:items-center", className)}>
      <div className="space-y-1 col-span-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        {description && <p className="text-xs text-muted-foreground/80">{description}</p>}
      </div>
      <div className="w-full col-span-2">{children}</div>
    </div>
  );
}
