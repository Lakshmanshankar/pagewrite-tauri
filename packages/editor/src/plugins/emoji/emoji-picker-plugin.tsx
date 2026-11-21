import { EmojiPicker, EmojiPickerContent, EmojiPickerSearch } from "@pagewrite/ui/components/ui/emoji-picker";
import { Popover, PopoverAnchor, PopoverContent } from "@pagewrite/ui/components/ui/popover";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getSelection, $isRangeSelection, COMMAND_PRIORITY_NORMAL, KEY_DOWN_COMMAND } from "lexical";
import { useCallback, useEffect, useRef, useState } from "react";

export function EmojiPickerPlugin() {
  const [editor] = useLexicalComposerContext();
  const [open, setOpen] = useState(false);
  const [anchorPos, setAnchorPos] = useState({ top: 0, left: 0 });
  const openTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event: KeyboardEvent) => {
        if (event.key === ":") {
          // Wait for the ":" to actually be inserted into the DOM
          if (openTimeoutRef.current) clearTimeout(openTimeoutRef.current);
          openTimeoutRef.current = setTimeout(() => {
            const domSelection = window.getSelection();
            if (domSelection && domSelection.rangeCount > 0) {
              const range = domSelection.getRangeAt(0);
              const rect = range.getBoundingClientRect();
              setAnchorPos({ top: rect.bottom, left: rect.left });
              setOpen(true);
            }
          }, 10);
        }
        return false;
      },
      COMMAND_PRIORITY_NORMAL,
    );
  }, [editor]);

  const handleSelect = useCallback(
    (emoji: string) => {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection) && selection.isCollapsed()) {
          const anchor = selection.anchor;
          if (anchor.type === "text") {
            const node = anchor.getNode();
            const textContent = node.getTextContent();
            if (anchor.offset > 0 && textContent[anchor.offset - 1] === ":") {
              // Select the colon backwards
              selection.anchor.set(anchor.key, anchor.offset - 1, "text");
              selection.removeText();
            }
          }
          selection.insertText(emoji);
        }
      });
      setOpen(false);

      // Return focus to editor
      setTimeout(() => editor.focus(), 0);
    },
    [editor],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          style={{
            position: "fixed",
            top: anchorPos.top,
            left: anchorPos.left,
            width: 0,
            height: 0,
            pointerEvents: "none",
          }}
        />
      </PopoverAnchor>
      <PopoverContent
        className="w-auto p-0 border-none bg-transparent shadow-none"
        align="start"
        sideOffset={4}
        onOpenAutoFocus={() => {
          // Allow Shadcn Popover to auto-focus the search input
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          editor.focus();
        }}
      >
        <div className="z-50 min-w-[220px] max-h-[350px] flex flex-col rounded-md border border-border bg-popover text-popover-foreground shadow-md outline-none animate-in fade-in-0 zoom-in-95">
          <EmojiPicker onEmojiSelect={(emojiObj) => handleSelect(emojiObj.emoji)} className="h-[350px] w-full">
            <EmojiPickerSearch
              placeholder="Search emoji..."
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  // Find the first rendered emoji button and simulate a click
                  // We dispatch PointerEvents because Frimousse/Radix may ignore standard clicks for focus reasons
                  const firstEmoji = document.querySelector('[data-slot="emoji-picker-emoji"]');
                  if (firstEmoji instanceof HTMLElement) {
                    firstEmoji.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
                    firstEmoji.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
                    firstEmoji.click();
                  }
                }
              }}
            />
            <EmojiPickerContent className="flex-1" />
          </EmojiPicker>
        </div>
      </PopoverContent>
    </Popover>
  );
}
