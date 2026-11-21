import { Input } from "@pagewrite/ui/components/ui/input";
import type * as React from "react";
import type { MultiSelectOptionDraft } from "./types";
import { createDraftFromInput } from "./utils";

function DefaultOptionEditorFields({
  draft,
  setDraft,
}: {
  draft: MultiSelectOptionDraft;
  setDraft: React.Dispatch<React.SetStateAction<MultiSelectOptionDraft>>;
}) {
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-1.5 text-xs text-muted-foreground">
          <span>Label</span>
          <Input
            onChange={(event) => {
              const nextLabel = event.target.value;

              setDraft((currentDraft) => ({
                ...currentDraft,
                label: nextLabel,
                value:
                  currentDraft.value === "" || currentDraft.value === createDraftFromInput(currentDraft.label).value
                    ? createDraftFromInput(nextLabel).value
                    : currentDraft.value,
              }));
            }}
            placeholder="Option label"
            value={draft.label}
          />
        </div>
        <div className="grid gap-1.5 text-xs text-muted-foreground">
          <span>Value</span>
          <Input
            onChange={(event) => {
              setDraft((currentDraft) => ({
                ...currentDraft,
                value: event.target.value,
              }));
            }}
            placeholder="option-value"
            value={draft.value}
          />
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-1.5 text-xs text-muted-foreground">
          <span>Group</span>
          <Input
            onChange={(event) => {
              setDraft((currentDraft) => ({
                ...currentDraft,
                group: event.target.value || undefined,
              }));
            }}
            placeholder="Optional group"
            value={draft.group ?? ""}
          />
        </div>
        <div className="grid gap-1.5 text-xs text-muted-foreground">
          <span>Keywords</span>
          <Input
            onChange={(event) => {
              setDraft((currentDraft) => ({
                ...currentDraft,
                keywords: event.target.value
                  .split(",")
                  .map((keyword) => keyword.trim())
                  .filter(Boolean),
              }));
            }}
            placeholder="search, aliases"
            value={draft.keywords?.join(", ") ?? ""}
          />
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-1.5 text-xs text-muted-foreground">
          <span>Light color</span>
          <Input
            onChange={(event) => {
              const light = event.target.value;

              setDraft((currentDraft) => ({
                ...currentDraft,
                color: light
                  ? {
                      ...currentDraft.color,
                      light,
                    }
                  : undefined,
              }));
            }}
            placeholder="oklch(...) or #hex"
            value={draft.color?.light ?? ""}
          />
        </div>
        <div className="grid gap-1.5 text-xs text-muted-foreground">
          <span>Dark color</span>
          <Input
            onChange={(event) => {
              setDraft((currentDraft) => ({
                ...currentDraft,
                color: currentDraft.color?.light
                  ? {
                      ...currentDraft.color,
                      dark: event.target.value || undefined,
                    }
                  : event.target.value
                    ? {
                        light: event.target.value,
                        dark: event.target.value,
                      }
                    : undefined,
              }));
            }}
            placeholder="Optional dark color"
            value={draft.color?.dark ?? ""}
          />
        </div>
      </div>
    </>
  );
}

export { DefaultOptionEditorFields };
