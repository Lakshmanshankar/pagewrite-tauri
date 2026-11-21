import { Badge, badgeVariants } from "@pagewrite/ui/components/ui/badge";
import { Button } from "@pagewrite/ui/components/ui/button";
import { Checkbox } from "@pagewrite/ui/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@pagewrite/ui/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@pagewrite/ui/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@pagewrite/ui/components/ui/popover";
import { cn } from "@pagewrite/ui/lib/utils";
import { cva } from "class-variance-authority";
import { ChevronDownIcon, MoreHorizontalIcon, PlusIcon, XIcon } from "lucide-react";
import * as React from "react";
import { DefaultOptionEditorFields } from "./multi-select/default-option-editor-fields";
import type {
  MultiSelectEditorMode,
  MultiSelectOption,
  MultiSelectOptionColor,
  MultiSelectOptionDraft,
  MultiSelectProps,
} from "./multi-select/types";
import { createDraftFromInput, createDraftFromOption, getColorStyles, stopEvent } from "./multi-select/utils";

const multiSelectTriggerVariants = cva(
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex min-h-9 w-full items-center gap-2 rounded-md border px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px]",
);

function OptionColorDot({ color }: { color?: MultiSelectOptionColor }) {
  if (!color) {
    return null;
  }

  return (
    <span
      aria-hidden
      className="size-2.5 shrink-0 rounded-full border [background-color:var(--multi-select-bg)] [border-color:var(--multi-select-border)] dark:[background-color:var(--multi-select-bg-dark)] dark:[border-color:var(--multi-select-border-dark)]"
      style={getColorStyles(color)}
    />
  );
}

function MultiSelectBadge({
  disabled,
  onRemove,
  option,
}: {
  disabled?: boolean;
  onRemove: () => void;
  option: MultiSelectOption;
}) {
  const colorStyles = getColorStyles(option.color);

  return (
    <span
      className={cn(
        badgeVariants({ variant: option.color ? "outline" : "secondary" }),
        option.color &&
          "[background-color:var(--multi-select-bg)] [border-color:var(--multi-select-border)] [color:var(--multi-select-fg)] dark:[background-color:var(--multi-select-bg-dark)] dark:[border-color:var(--multi-select-border-dark)] dark:[color:var(--multi-select-fg-dark)]",
      )}
      style={colorStyles}
    >
      <span className="max-w-40 truncate">{option.label}</span>
      <button
        type="button"
        className="rounded-sm opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none"
        disabled={disabled}
        onClick={(event) => {
          stopEvent(event);
          onRemove();
        }}
        onMouseDown={stopEvent}
      >
        <XIcon className="size-3" />
        <span className="sr-only">Remove {option.label}</span>
      </button>
    </span>
  );
}

function MultiSelect({
  className,
  createLabel = (input) => `Create "${input}"`,
  defaultValue = [],
  disabled,
  emptyMessage = "No options found.",
  maxDisplayedValues = 4,
  onCreateOption,
  onDeleteOption,
  onUpdateOption,
  onValueChange,
  options,
  placeholder = "Select options",
  quickCreate,
  renderOptionEditorFields,
  searchPlaceholder = "Search options...",
  value,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const [localOptions, setLocalOptions] = React.useState<Record<string, MultiSelectOption>>({});
  const [deletedValues, setDeletedValues] = React.useState<string[]>([]);
  const [editorMode, setEditorMode] = React.useState<MultiSelectEditorMode | null>(null);
  const [editingOptionValue, setEditingOptionValue] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<MultiSelectOptionDraft>(createDraftFromInput(""));
  const [isSaving, setIsSaving] = React.useState(false);
  const [deletingOptionValue, setDeletingOptionValue] = React.useState<string | null>(null);
  const isSavingRef = React.useRef(false);
  const deletingValuesRef = React.useRef(new Set<string>());

  const selectedValues = value ?? internalValue;

  const allOptions = React.useMemo(() => {
    const mergedOptions = new Map<string, MultiSelectOption>();

    for (const option of options) {
      if (!deletedValues.includes(option.value)) {
        mergedOptions.set(option.value, option);
      }
    }

    for (const option of Object.values(localOptions)) {
      if (!deletedValues.includes(option.value)) {
        mergedOptions.set(option.value, option);
      }
    }

    return Array.from(mergedOptions.values());
  }, [deletedValues, localOptions, options]);

  const selectedOptions = React.useMemo(() => {
    return selectedValues
      .map((selectedValue) => allOptions.find((option) => option.value === selectedValue))
      .filter((option): option is MultiSelectOption => !!option);
  }, [allOptions, selectedValues]);

  const groupedOptions = React.useMemo(() => {
    const nextGroups = new Map<string, MultiSelectOption[]>();

    for (const option of allOptions) {
      const groupName = option.group ?? "";
      const group = nextGroups.get(groupName);

      if (group) {
        group.push(option);
      } else {
        nextGroups.set(groupName, [option]);
      }
    }

    return nextGroups;
  }, [allOptions]);

  React.useEffect(() => {
    if (!open) {
      setSearch("");
      setEditorMode(null);
      setEditingOptionValue(null);
      setDraft(createDraftFromInput(""));
    }
  }, [open]);

  function updateValues(nextValue: string[]) {
    if (value === undefined) {
      setInternalValue(nextValue);
    }

    onValueChange?.(nextValue);
  }

  function removeValue(optionValue: string) {
    updateValues(selectedValues.filter((selectedValue) => selectedValue !== optionValue));
  }

  function toggleValue(optionValue: string) {
    if (selectedValues.includes(optionValue)) {
      removeValue(optionValue);
      return;
    }

    updateValues([...selectedValues, optionValue]);
  }

  function beginCreateOption() {
    setEditorMode("create");
    setEditingOptionValue(null);
    setDraft(createDraftFromInput(search));
  }

  function beginEditOption(option: MultiSelectOption) {
    setEditorMode("edit");
    setEditingOptionValue(option.value);
    setDraft(createDraftFromOption(option));
  }

  function cancelEditing() {
    setEditorMode(null);
    setEditingOptionValue(null);
    setDraft(createDraftFromInput(""));
  }

  async function handleSaveOption() {
    if (isSavingRef.current) {
      return;
    }

    const normalizedDraft: MultiSelectOptionDraft = {
      ...draft,
      group: draft.group?.trim() || undefined,
      keywords: draft.keywords?.filter(Boolean),
      label: draft.label.trim(),
      value: draft.value.trim(),
    };

    if (!normalizedDraft.label || !normalizedDraft.value) {
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);

    try {
      if (editorMode === "create") {
        const createdOption = (await onCreateOption?.(normalizedDraft)) ?? {
          ...normalizedDraft,
        };

        if (createdOption) {
          setLocalOptions((currentOptions) => ({
            ...currentOptions,
            [createdOption.value]: createdOption,
          }));

          if (!selectedValues.includes(createdOption.value)) {
            updateValues([...selectedValues, createdOption.value]);
          }
        }
      }

      if (editorMode === "edit" && editingOptionValue) {
        const currentOption = allOptions.find((option) => option.value === editingOptionValue);
        if (!currentOption) {
          return;
        }

        const updatedOption = (await onUpdateOption?.(currentOption, normalizedDraft)) ?? {
          ...currentOption,
          ...normalizedDraft,
        };

        if (updatedOption) {
          setLocalOptions((currentOptions) => {
            const nextOptions = { ...currentOptions };
            delete nextOptions[editingOptionValue];
            nextOptions[updatedOption.value] = updatedOption;
            return nextOptions;
          });

          if (updatedOption.value !== editingOptionValue) {
            setDeletedValues((currentValues) =>
              currentValues.includes(editingOptionValue) ? currentValues : [...currentValues, editingOptionValue],
            );
            updateValues(
              selectedValues.map((selectedValue) =>
                selectedValue === editingOptionValue ? updatedOption.value : selectedValue,
              ),
            );
          }
        }
      }

      cancelEditing();
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  }

  async function handleDeleteOption(option: MultiSelectOption) {
    if (deletingValuesRef.current.has(option.value)) {
      return;
    }

    deletingValuesRef.current.add(option.value);
    setDeletingOptionValue(option.value);

    try {
      const deleted = (await onDeleteOption?.(option)) ?? true;
      if (!deleted) {
        return;
      }

      setLocalOptions((currentOptions) => {
        const nextOptions = { ...currentOptions };
        delete nextOptions[option.value];
        return nextOptions;
      });
      setDeletedValues((currentValues) =>
        currentValues.includes(option.value) ? currentValues : [...currentValues, option.value],
      );
      removeValue(option.value);

      if (editingOptionValue === option.value) {
        cancelEditing();
      }
    } finally {
      deletingValuesRef.current.delete(option.value);
      setDeletingOptionValue(null);
    }
  }

  const normalizedSearch = search.trim().toLowerCase();
  const canCreateOption =
    !!onCreateOption &&
    normalizedSearch.length > 0 &&
    !allOptions.some(
      (option) => option.value.toLowerCase() === normalizedSearch || option.label.toLowerCase() === normalizedSearch,
    );

  const optionBeingEdited = editingOptionValue
    ? allOptions.find((option) => option.value === editingOptionValue)
    : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div
          aria-disabled={disabled}
          aria-expanded={open}
          className={cn(multiSelectTriggerVariants(), disabled && "pointer-events-none", className)}
          onKeyDown={(event) => {
            if (disabled) {
              return;
            }

            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setOpen((currentOpen) => !currentOpen);
            }
          }}
          role="combobox"
          tabIndex={disabled ? -1 : 0}
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            {selectedOptions.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              <>
                {selectedOptions.slice(0, maxDisplayedValues).map((option) => (
                  <MultiSelectBadge
                    key={option.value}
                    disabled={disabled}
                    onRemove={() => removeValue(option.value)}
                    option={option}
                  />
                ))}
                {selectedOptions.length > maxDisplayedValues ? (
                  <Badge variant="outline">+{selectedOptions.length - maxDisplayedValues}</Badge>
                ) : null}
              </>
            )}
          </div>
          <ChevronDownIcon className="text-muted-foreground size-4 shrink-0 opacity-70" />
        </div>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[--radix-popover-trigger-width] p-0">
        <Command shouldFilter>
          <CommandInput onValueChange={setSearch} placeholder={searchPlaceholder} value={search} />

          {editorMode === "create" ? (
            <div className="border-b px-3 py-3">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">Create option</p>
                  <p className="text-muted-foreground text-xs">Configure the option before saving it.</p>
                </div>
              </div>

              <div className="space-y-3">
                {renderOptionEditorFields ? (
                  renderOptionEditorFields({
                    draft,
                    mode: editorMode,
                    option: optionBeingEdited,
                    setDraft,
                  })
                ) : (
                  <DefaultOptionEditorFields draft={draft} setDraft={setDraft} />
                )}
              </div>

              <div className="mt-3 flex items-center justify-end gap-2">
                <Button onClick={cancelEditing} size="sm" type="button" variant="ghost">
                  Cancel
                </Button>
                <Button
                  disabled={isSaving || !draft.label.trim() || !draft.value.trim()}
                  onClick={() => void handleSaveOption()}
                  size="sm"
                  type="button"
                >
                  {isSaving ? "Saving..." : editorMode === "create" ? "Create option" : "Save changes"}
                </Button>
              </div>
            </div>
          ) : null}

          <CommandList className="max-h-80">
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            {canCreateOption ? (
              <CommandGroup>
                <CommandItem
                  onSelect={async () => {
                    if (quickCreate) {
                      if (isSavingRef.current) return;
                      const draftValue = search.trim();
                      if (!draftValue) return;
                      const normalizedDraft: MultiSelectOptionDraft = {
                        label: draftValue,
                        value: draftValue,
                      };
                      isSavingRef.current = true;
                      setIsSaving(true);
                      try {
                        const createdOption = (await onCreateOption?.(normalizedDraft)) ?? {
                          ...normalizedDraft,
                        };
                        if (createdOption) {
                          setLocalOptions((currentOptions) => ({
                            ...currentOptions,
                            [createdOption.value]: createdOption,
                          }));
                          if (!selectedValues.includes(createdOption.value)) {
                            updateValues([...selectedValues, createdOption.value]);
                          }
                        }
                        setSearch("");
                      } finally {
                        isSavingRef.current = false;
                        setIsSaving(false);
                      }
                    } else {
                      beginCreateOption();
                    }
                  }}
                  value={`create-${search}`}
                >
                  <PlusIcon className="size-4" />
                  <span>{createLabel(search.trim())}</span>
                </CommandItem>
              </CommandGroup>
            ) : null}
            {Array.from(groupedOptions.entries()).map(([groupName, groupOptions]) => (
              <CommandGroup heading={groupName || undefined} key={groupName || "default"}>
                {groupOptions.map((option) => {
                  const isSelected = selectedValues.includes(option.value);
                  const canEdit = !!onUpdateOption && option.editable !== false;
                  const canDelete = !!onDeleteOption && option.deletable !== false;
                  const hasActions = canEdit || canDelete;
                  const isEditingOption = editorMode === "edit" && editingOptionValue === option.value;

                  if (isEditingOption) {
                    return (
                      <div className="border-b px-3 py-3 last:border-b-0" key={option.value}>
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <OptionColorDot color={option.color} />
                            <div className="flex min-w-0 flex-col">
                              <p className="truncate text-sm font-medium">{option.label}</p>
                              <p className="text-muted-foreground text-xs">
                                Update the option fields and keep the selected values in sync.
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {renderOptionEditorFields ? (
                            renderOptionEditorFields({
                              draft,
                              mode: editorMode,
                              option,
                              setDraft,
                            })
                          ) : (
                            <DefaultOptionEditorFields draft={draft} setDraft={setDraft} />
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-end gap-2">
                          <Button onClick={cancelEditing} size="sm" type="button" variant="ghost">
                            Cancel
                          </Button>
                          <Button
                            disabled={isSaving || !draft.label.trim() || !draft.value.trim()}
                            onClick={() => void handleSaveOption()}
                            size="sm"
                            type="button"
                          >
                            {isSaving ? "Saving..." : "Save changes"}
                          </Button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <CommandItem
                      disabled={option.disabled}
                      key={option.value}
                      keywords={option.keywords}
                      onSelect={() => toggleValue(option.value)}
                      value={`${option.label} ${option.value} ${option.group ?? ""}`}
                    >
                      <Checkbox
                        aria-hidden
                        checked={isSelected}
                        className="pointer-events-none data-[state=checked]:text-white dark:data-[state=checked]:text-white"
                      />
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <OptionColorDot color={option.color} />
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate">{option.label}</span>
                          {option.group ? <span className="text-muted-foreground text-xs">{option.group}</span> : null}
                        </div>
                      </div>
                      <div className="ml-auto flex items-center gap-1">
                        {hasActions ? (
                          <DropdownMenu modal={false}>
                            <DropdownMenuTrigger asChild>
                              <button
                                className="text-muted-foreground hover:text-foreground inline-flex size-7 items-center justify-center rounded-sm"
                                onClick={stopEvent}
                                onMouseDown={stopEvent}
                                type="button"
                              >
                                <MoreHorizontalIcon className="size-3.5" />
                                <span className="sr-only">Open actions for {option.label}</span>
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" side="right">
                              {canEdit ? (
                                <DropdownMenuItem
                                  onSelect={(event) => {
                                    event.preventDefault();
                                    beginEditOption(option);
                                  }}
                                >
                                  Edit
                                </DropdownMenuItem>
                              ) : null}
                              {canDelete ? (
                                <DropdownMenuItem
                                  disabled={deletingOptionValue === option.value}
                                  onSelect={(event) => {
                                    event.preventDefault();
                                    void handleDeleteOption(option);
                                  }}
                                  variant="destructive"
                                >
                                  Delete
                                </DropdownMenuItem>
                              ) : null}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : null}
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export { MultiSelect };
export type {
  MultiSelectEditorMode,
  MultiSelectOption,
  MultiSelectOptionColor,
  MultiSelectOptionDraft,
  MultiSelectProps,
};
