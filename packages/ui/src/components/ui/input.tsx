import { cn } from "@pagewrite/ui/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef } from "react";

const inputVariants = cva(
  "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground flex w-full min-w-0 rounded-md border bg-transparent shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-input dark:bg-input border-border h-9 px-3 py-1 text-base md:text-sm focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive file:h-7",
        inline:
          "border-input h-8 px-2 py-1.5 text-sm border bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive file:h-6",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

const Input = forwardRef<HTMLInputElement, React.ComponentProps<"input"> & VariantProps<typeof inputVariants>>(
  function Input({ className, type, variant, ...props }, ref) {
    return (
      <input ref={ref} type={type} data-slot="input" className={cn(inputVariants({ variant, className }))} {...props} />
    );
  },
);

export { Input, inputVariants };
