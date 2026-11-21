import type * as React from "react";

type MultiSelectOptionColor = {
  light: string;
  dark?: string;
  lightForeground?: string;
  darkForeground?: string;
  lightBorder?: string;
  darkBorder?: string;
};

type MultiSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
  editable?: boolean;
  deletable?: boolean;
  group?: string;
  keywords?: string[];
  color?: MultiSelectOptionColor;
  data?: Record<string, string>;
};

type MultiSelectOptionDraft = {
  value: string;
  label: string;
  group?: string;
  keywords?: string[];
  color?: MultiSelectOptionColor;
  data?: Record<string, string>;
};

type MultiSelectEditorMode = "create" | "edit";

type MultiSelectProps = {
  className?: string;
  createLabel?: (input: string) => string;
  defaultValue?: string[];
  disabled?: boolean;
  emptyMessage?: string;
  maxDisplayedValues?: number;
  onCreateOption?: (
    draft: MultiSelectOptionDraft,
  ) => Promise<MultiSelectOption | null | undefined> | MultiSelectOption | null | undefined;
  onDeleteOption?: (option: MultiSelectOption) => Promise<boolean | undefined> | boolean | undefined;
  onUpdateOption?: (
    option: MultiSelectOption,
    draft: MultiSelectOptionDraft,
  ) => Promise<MultiSelectOption | null | undefined> | MultiSelectOption | null | undefined;
  onValueChange?: (value: string[]) => void;
  options: MultiSelectOption[];
  placeholder?: string;
  quickCreate?: boolean;
  renderOptionEditorFields?: (context: {
    draft: MultiSelectOptionDraft;
    mode: MultiSelectEditorMode;
    option?: MultiSelectOption;
    setDraft: React.Dispatch<React.SetStateAction<MultiSelectOptionDraft>>;
  }) => React.ReactNode;
  searchPlaceholder?: string;
  value?: string[];
};

export type {
  MultiSelectEditorMode,
  MultiSelectOption,
  MultiSelectOptionColor,
  MultiSelectOptionDraft,
  MultiSelectProps,
};
