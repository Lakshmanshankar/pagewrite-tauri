import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../../lib/utils.js";

const textVariants = cva("", {
  variants: {
    variant: {
      lead: "text-base leading-7 text-foreground",
      paragraph: "text-sm leading-6 text-foreground",
      muted: "text-sm leading-6 text-muted-foreground",
      small: "text-sm font-medium leading-none text-foreground",
      tiny: "text-xs leading-none text-muted-foreground",
      large: "text-lg font-semibold leading-tight text-foreground",
    },
  },
  defaultVariants: {
    variant: "paragraph",
  },
});

const defaultElementByVariant: Record<NonNullable<VariantProps<typeof textVariants>["variant"]>, React.ElementType> = {
  lead: "p",
  paragraph: "p",
  muted: "p",
  small: "span",
  tiny: "small",
  large: "div",
};

export type TextProps = React.HTMLAttributes<HTMLElement> &
  VariantProps<typeof textVariants> & {
    as?: React.ElementType;
    value?: string;
  };

export function Text({ as, children, className, value, variant = "paragraph", ...props }: TextProps) {
  const Comp = as ?? defaultElementByVariant[variant as keyof typeof defaultElementByVariant];

  return (
    <Comp className={cn(textVariants({ variant }), className)} {...props}>
      {value ?? children}
    </Comp>
  );
}

export { textVariants };
