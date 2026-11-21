import { badgeVariants } from "@pagewrite/ui/components/ui/badge";
import { Input } from "@pagewrite/ui/components/ui/input";
import { cn } from "@pagewrite/ui/lib/utils";
import { XIcon } from "lucide-react";
import * as React from "react";

export type StringListInputProps = {
  className?: string;
  disabled?: boolean;
  onChange: (value: string[]) => void;
  placeholder?: string;
  value: string[];
};

export function StringListInput({
  className,
  disabled = false,
  onChange,
  placeholder = "Type and press Enter",
  value,
}: StringListInputProps) {
  const [draft, setDraft] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  function addDraft() {
    const nextItem = draft.trim();
    if (!nextItem || value.includes(nextItem)) {
      setDraft("");
      return;
    }

    onChange([...value, nextItem]);
    setDraft("");
  }

  function removeItem(item: string) {
    onChange(value.filter((currentItem) => currentItem !== item));
  }

  return (
    <div
      className={cn(
        "border-input bg-background focus-within:border-ring focus-within:ring-ring/50 flex min-h-9 w-full flex-wrap items-center gap-2 rounded-md border px-3 py-2 shadow-xs transition-[color,box-shadow] focus-within:ring-[3px]",
        className,
      )}
      onClick={() => inputRef.current?.focus()}
    >
      {value.map((item) => (
        <span key={item} className={cn(badgeVariants({ variant: "secondary" }))}>
          <span className="max-w-40 truncate">{item}</span>
          <button
            type="button"
            className="rounded-sm opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none"
            disabled={disabled}
            onClick={() => removeItem(item)}
          >
            <XIcon className="size-3" />
            <span className="sr-only">Remove {item}</span>
          </button>
        </span>
      ))}
      <Input
        ref={inputRef}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") {
            return;
          }

          event.preventDefault();
          addDraft();
        }}
        onBlur={addDraft}
        disabled={disabled}
        placeholder={placeholder}
        className="h-auto min-w-32 flex-1 border-0 bg-transparent! p-0 shadow-none focus-visible:ring-0"
      />
    </div>
  );
}
