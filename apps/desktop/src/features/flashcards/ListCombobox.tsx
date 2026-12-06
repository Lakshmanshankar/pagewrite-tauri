import {
  Badge,
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  cn,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@pagewrite/ui";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import * as React from "react";
import type { FlashcardList } from "./types.js";

export interface ListComboboxProps {
  id?: string;
  lists: FlashcardList[];
  value: string | null;
  onSelect: (listId: string) => void;
  allowCreate?: boolean;
  onCreateList?: (name: string) => FlashcardList;
  placeholder?: string;
  emptyText?: string;
  "aria-label"?: string;
}

export function ListCombobox({
  id,
  lists,
  value,
  onSelect,
  allowCreate = false,
  onCreateList,
  placeholder = "Select a flashcard list...",
  emptyText = "No lists found.",
  "aria-label": ariaLabel,
}: ListComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  const selectedList = React.useMemo(() => lists.find((l) => l.id === value) ?? null, [lists, value]);

  const trimmedSearch = search.trim();
  const hasExactMatch = React.useMemo(
    () => lists.some((l) => l.name.toLowerCase() === trimmedSearch.toLowerCase()),
    [lists, trimmedSearch],
  );

  const canCreate = allowCreate && Boolean(onCreateList) && trimmedSearch.length > 0 && !hasExactMatch;

  const handleSelectList = (listId: string) => {
    onSelect(listId);
    setOpen(false);
    setSearch("");
  };

  const handleCreate = () => {
    if (!onCreateList || !trimmedSearch) return;
    const created = onCreateList(trimmedSearch);
    onSelect(created.id);
    setOpen(false);
    setSearch("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          className="w-full justify-between font-normal"
        >
          <span className={cn("truncate", !selectedList && "text-muted-foreground")}>
            {selectedList ? selectedList.name : placeholder}
          </span>
          <span className="ml-2 flex items-center gap-2 shrink-0">
            {selectedList && (
              <Badge variant="secondary" className="text-[11px] px-1.5 py-0">
                {selectedList.cards.length}
              </Badge>
            )}
            <ChevronsUpDown className="h-4 w-4 opacity-50" />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command shouldFilter={true}>
          <CommandInput placeholder="Search lists..." value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandEmpty>{canCreate ? null : emptyText}</CommandEmpty>
            {lists.length > 0 && (
              <CommandGroup>
                {lists.map((list) => {
                  const isSelected = list.id === value;
                  return (
                    <CommandItem
                      key={list.id}
                      value={`${list.name} ${list.id}`}
                      onSelect={() => handleSelectList(list.id)}
                      className="flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Check className={cn("h-4 w-4 shrink-0", isSelected ? "opacity-100" : "opacity-0")} />
                        <span className="truncate">{list.name}</span>
                      </span>
                      <Badge variant="secondary" className="ml-2 shrink-0 text-[11px] px-1.5 py-0">
                        {list.cards.length}
                      </Badge>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
            {canCreate && (
              <CommandGroup>
                <CommandItem
                  value={`__create__ ${trimmedSearch}`}
                  onSelect={handleCreate}
                  className="text-primary font-medium"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span className="truncate">Create list: {trimmedSearch}</span>
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
