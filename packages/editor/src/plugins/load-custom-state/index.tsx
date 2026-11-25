import { Button } from "@pagewrite/ui/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@pagewrite/ui/components/ui/popover";
import { convertToLexical } from "@pagewrite/mdx-utils";
import type { LexicalEditor, SerializedEditorState } from "lexical";
import { FileUp } from "lucide-react";
import type * as React from "react";
import { REHIGHLIGHT_CODE_BLOCKS_COMMAND } from "../code-highlight";

export function loadMDXEditorState(editor: LexicalEditor, mdxString: string) {
  try {
    const lexicalData = convertToLexical(mdxString);
    const editorState = editor.parseEditorState(lexicalData as SerializedEditorState);
    editor.setEditorState(editorState);
    editor.dispatchCommand(REHIGHLIGHT_CODE_BLOCKS_COMMAND, undefined);
    return { success: true, error: null };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to convert MDX to Lexical" };
  }
}

type LoadMDXPopoverProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mdxInput: string;
  setMdxInput: (v: string) => void;
  onLoad: () => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLTextAreaElement>;
};

export function LoadMDXPopover({ open, onOpenChange, mdxInput, setMdxInput, onLoad, onKeyDown }: LoadMDXPopoverProps) {
  return (
    <>
      <div className="h-6 w-px bg-border" />

      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex size-9 items-center justify-center rounded-full transition-all hover:bg-accent text-foreground"
            title="Load MDX"
          >
            <FileUp className="size-4" />
          </button>
        </PopoverTrigger>

        <PopoverContent
          side="top"
          align="center"
          className="w-96 p-4"
        >
          <div className="space-y-3">
            <div className="space-y-2">
              <label htmlFor="mdx-input" className="text-sm font-medium text-foreground">
                Load MDX Content
              </label>

              <textarea
                id="mdx-input"
                value={mdxInput}
                onChange={(e) => setMdxInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Paste MDX content here... Press Cmd/Ctrl+Enter to load"
                className="min-h-[200px] w-full resize-none rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Press Cmd/Ctrl+Enter to load</p>
              <Button onClick={onLoad} size="sm" disabled={!mdxInput.trim()}>
                Load MDX
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}
