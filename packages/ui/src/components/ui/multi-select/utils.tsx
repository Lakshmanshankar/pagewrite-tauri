import type * as React from "react";
import type { MultiSelectOption, MultiSelectOptionColor, MultiSelectOptionDraft } from "./types";

function getColorStyles(color?: MultiSelectOptionColor) {
  if (!color) {
    return undefined;
  }

  return {
    "--multi-select-bg": color.light,
    "--multi-select-bg-dark": color.dark ?? color.light,
    "--multi-select-fg": color.lightForeground ?? "var(--color-foreground)",
    "--multi-select-fg-dark": color.darkForeground ?? color.lightForeground ?? "var(--color-foreground)",
    "--multi-select-border": color.lightBorder ?? color.light,
    "--multi-select-border-dark": color.darkBorder ?? color.dark ?? color.lightBorder ?? color.light,
  } as React.CSSProperties;
}

function createDraftFromInput(input: string): MultiSelectOptionDraft {
  const trimmedInput = input.trim();

  return {
    label: trimmedInput,
    value: trimmedInput.toLowerCase().replaceAll(/\s+/g, "-"),
  };
}

function createDraftFromOption(option: MultiSelectOption): MultiSelectOptionDraft {
  return {
    label: option.label,
    value: option.value,
    group: option.group,
    keywords: option.keywords,
    color: option.color,
    data: option.data,
  };
}

function stopEvent(event: React.MouseEvent | React.KeyboardEvent) {
  event.preventDefault();
  event.stopPropagation();
}

export { createDraftFromInput, createDraftFromOption, getColorStyles, stopEvent };
