import { cn } from "@pagewrite/ui/lib/utils";
import { Content, Header, Item, Root, Trigger } from "@radix-ui/react-accordion";
import { ChevronDownIcon } from "lucide-react";
import type * as React from "react";

function Accordion({ ...props }: React.ComponentProps<typeof Root>) {
  return <Root data-slot="accordion" {...props} />;
}

function AccordionItem({ className, ...props }: React.ComponentProps<typeof Item>) {
  return <Item data-slot="accordion-item" className={cn("border border-border rounded-md", className)} {...props} />;
}

function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof Trigger>) {
  return (
    <Header className="flex">
      <Trigger
        data-slot="accordion-trigger"
        className={cn(
          "flex flex-1 items-center justify-between gap-2 px-3 py-2 text-sm font-medium transition-all hover:bg-muted/60 rounded-md data-[state=open]:rounded-b-none data-[state=open]:bg-muted/40",
          className,
        )}
        {...props}
      >
        <span className="truncate">{children}</span>
        <ChevronDownIcon className="size-4 shrink-0 transition-transform data-[state=open]:rotate-180" />
      </Trigger>
    </Header>
  );
}

function AccordionContent({ className, ...props }: React.ComponentProps<typeof Content>) {
  return (
    <Content
      data-slot="accordion-content"
      className={cn("px-3 pb-3 pt-2 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
