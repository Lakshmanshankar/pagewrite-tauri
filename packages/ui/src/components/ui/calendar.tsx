import { buttonVariants } from "@pagewrite/ui/components/ui/button";
import { cn } from "@pagewrite/ui/lib/utils";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import type * as React from "react";
import { DayPicker, type DayPickerProps, type DropdownProps } from "react-day-picker";

export type CalendarProps = DayPickerProps & {
  className?: string;
};

function CalendarDropdown({ options, className, components: _c, classNames: _cn, ...selectProps }: DropdownProps) {
  return (
    <div className="relative inline-flex items-center">
      <select
        className={cn(
          "h-7 appearance-none rounded-md border border-input bg-background/50 pl-2 pr-5 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer",
          className,
        )}
        {...selectProps}
      >
        {options?.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            className="bg-popover text-popover-foreground"
          >
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1 size-3 text-muted-foreground" />
    </div>
  );
}

function CalendarChevron({
  orientation,
  className,
  ...props
}: {
  orientation?: "up" | "down" | "left" | "right";
  className?: string;
}) {
  if (orientation === "left") {
    return <ChevronLeft className={cn("size-4", className)} {...props} />;
  }
  if (orientation === "right") {
    return <ChevronRight className={cn("size-4", className)} {...props} />;
  }
  return <ChevronDown className={cn("size-3 text-muted-foreground", className)} {...props} />;
}

function CalendarPreviousMonthButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        buttonVariants({ variant: "outline", size: "icon" }),
        "size-7 bg-transparent p-0 opacity-70 hover:opacity-100 disabled:opacity-30",
        className,
      )}
      {...props}
    />
  );
}

function CalendarNextMonthButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        buttonVariants({ variant: "outline", size: "icon" }),
        "size-7 bg-transparent p-0 opacity-70 hover:opacity-100 disabled:opacity-30",
        className,
      )}
      {...props}
    />
  );
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  fixedWeeks = true,
  captionLayout = "dropdown",
  navLayout = "around",
  startMonth = new Date(1950, 0),
  endMonth = new Date(2050, 11),
  components,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      fixedWeeks={fixedWeeks}
      captionLayout={captionLayout}
      navLayout={navLayout}
      startMonth={startMonth}
      endMonth={endMonth}
      className={cn("p-3", className)}
      classNames={{
        root: "relative",
        months: "flex flex-col sm:flex-row gap-4",
        month: "relative flex flex-col gap-3",
        month_caption: "flex items-center justify-center h-8 relative px-8",
        caption_label: "text-sm font-medium",
        dropdowns: "flex items-center justify-center gap-1.5",
        button_previous: "absolute left-0 top-0.5",
        button_next: "absolute right-0 top-0.5",
        month_grid: "w-full border-collapse space-y-1",
        weekdays: "flex justify-between",
        weekday: "text-muted-foreground w-8 font-normal text-xs text-center",
        weeks: "flex flex-col gap-1 w-full",
        week: "flex w-full justify-between",
        day: "size-8 p-0 text-center text-sm relative flex items-center justify-center",
        day_button: cn(
          buttonVariants({ variant: "ghost" }),
          "size-8 rounded-md p-0 font-normal transition-none aria-selected:opacity-100",
        ),
        selected:
          "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:!bg-primary [&>button]:hover:!text-primary-foreground font-semibold",
        today: "[&>button]:bg-accent [&>button]:text-accent-foreground font-medium",
        outside:
          "day-outside text-muted-foreground opacity-35 aria-selected:bg-accent/50 aria-selected:text-muted-foreground",
        disabled: "text-muted-foreground opacity-30 cursor-not-allowed pointer-events-none",
        hidden: "invisible flex-1",
        range_start: "day-range-start rounded-s-md bg-accent [&>button]:bg-primary [&>button]:text-primary-foreground",
        range_end: "day-range-end rounded-e-md bg-accent [&>button]:bg-primary [&>button]:text-primary-foreground",
        range_middle: "bg-accent !text-foreground [&>button]:bg-transparent [&>button]:!text-foreground",
        ...classNames,
      }}
      components={{
        Chevron: CalendarChevron,
        Dropdown: CalendarDropdown,
        PreviousMonthButton: CalendarPreviousMonthButton,
        NextMonthButton: CalendarNextMonthButton,
        ...components,
      }}
      {...props}
    />
  );
}

Calendar.displayName = "Calendar";

export { Calendar };
