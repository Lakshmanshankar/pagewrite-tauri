import { ScrollArea } from "@pagewrite/ui/components/ui/scroll-area";
import { cn } from "@pagewrite/ui/lib/utils";
import { $isCodeNode } from "@lexical/code";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { mergeRegister } from "@lexical/utils";
import {
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  COMMAND_PRIORITY_CRITICAL,
  KEY_ARROW_DOWN_COMMAND,
  KEY_ARROW_UP_COMMAND,
  KEY_ENTER_COMMAND,
  KEY_ESCAPE_COMMAND,
} from "lexical";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { menuItems, type SlashMenuItem } from "./options";

const MENU_HEIGHT_IN_PX = 350;
const MENU_WIDTH_IN_PX = 260;
function getSearchableText(item: SlashMenuItem) {
  return [item.label, item.value, item.group, item.description, item.shortcut, ...(item.keywords ?? [])]
    .join(" ")
    .toLowerCase();
}

export function SlashMenuPlugin() {
  const [editor] = useLexicalComposerContext();
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [position, setPosition] = useState<"below" | "top">("below");
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hasPositionedRef = useRef(false);

  const filteredItems = useMemo(() => {
    const query = searchValue.trim().toLowerCase();

    if (!query) return menuItems;
    return menuItems.filter((item) => getSearchableText(item).includes(query));
  }, [searchValue]);

  const closeMenu = useCallback(() => {
    setIsVisible(false);
    hasPositionedRef.current = false;
    setTimeout(() => {
      setShow(false);
      setSearchValue("");
      setSelectedIndex(0);
    }, 100);
  }, []);

  const handleSelect = useCallback(
    (item: SlashMenuItem) => {
      editor.update(
        () => {
          const selection = $getSelection();
          if ($isRangeSelection(selection)) {
            const node = selection.anchor.getNode();
            if (!$isElementNode(node)) {
              const text = node.getTextContent();
              const cursorOffset = selection.anchor.offset;
              const textUntilCursor = text.slice(0, cursorOffset);
              const slashIndex = textUntilCursor.lastIndexOf("/");
              if (slashIndex !== -1) {
                selection.anchor.set(node.getKey(), slashIndex, "text");
                selection.focus.set(node.getKey(), cursorOffset, "text");
                selection.removeText();
              }
            }
          }
        },
        {
          onUpdate: () => {
            item.command(editor);
            setIsVisible(false);
            hasPositionedRef.current = false;
            setTimeout(() => {
              setShow(false);
              setSearchValue("");
              setSelectedIndex(0);
            }, 50);
          },
        },
      );
    },
    [editor],
  );

  const updateMenu = useCallback(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection) || !selection.isCollapsed()) {
      closeMenu();
      return;
    }

    const node = selection.anchor.getNode();
    const parent = node.getParent();

    if ($isCodeNode(node) || (parent && $isCodeNode(parent)) || $isElementNode(node)) {
      closeMenu();
      return;
    }

    const textContent = node.getTextContent();
    const cursorOffset = selection.anchor.offset;
    const textUntilCursor = textContent.slice(0, cursorOffset);
    const slashIndex = textUntilCursor.lastIndexOf("/");

    if (slashIndex === -1) {
      closeMenu();
      return;
    }

    // Must be start of line or preceded by whitespace
    const prevChar = textUntilCursor[slashIndex - 1];
    const isPrecededByWhitespace = slashIndex === 0 || (prevChar !== undefined && /\s/.test(prevChar));
    if (!isPrecededByWhitespace) {
      closeMenu();
      return;
    }

    const query = textUntilCursor.slice(slashIndex + 1);

    // If query contains space or newline, user canceled slash command
    if (/\s/.test(query)) {
      closeMenu();
      return;
    }

    setSearchValue(query);
    setSelectedIndex(0);
    setShow(true);

    if (!hasPositionedRef.current) {
      hasPositionedRef.current = true;
      setTimeout(() => {
        const domSelection = window.getSelection();
        if (domSelection && domSelection.rangeCount > 0 && ref.current) {
          try {
            const domRange = domSelection.getRangeAt(0);
            const rect = domRange.getBoundingClientRect();

            const isAbove = window.innerHeight - rect.bottom < MENU_HEIGHT_IN_PX;
            const top = isAbove
              ? `${rect.bottom + window.scrollY - MENU_HEIGHT_IN_PX - 10}px`
              : `${rect.bottom + window.scrollY + 8}px`;
            const left = Math.min(
              Math.max(window.scrollX + 16, rect.left + window.scrollX - 28),
              window.scrollX + window.innerWidth - MENU_WIDTH_IN_PX - 16,
            );

            setPosition(isAbove ? "top" : "below");
            ref.current.style.top = top;
            ref.current.style.left = `${left}px`;
          } catch (error) {
            console.warn("Failed to get cursor position:", error);
          }
        }
        setIsVisible(true);
      }, 0);
    }
  }, [closeMenu]);

  useEffect(() => {
    const itemRef = itemRefs.current[selectedIndex];
    if (itemRef) {
      itemRef.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [selectedIndex]);

  useEffect(() => {
    if (filteredItems.length === 0) {
      setSelectedIndex(0);
      return;
    }

    setSelectedIndex((index) => Math.min(index, filteredItems.length - 1));
  }, [filteredItems.length]);

  useEffect(() => {
    return mergeRegister(
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          updateMenu();
        });
      }),
      editor.registerCommand(
        KEY_ARROW_DOWN_COMMAND,
        (event) => {
          if (!show || filteredItems.length === 0) return false;
          event?.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
          return true;
        },
        COMMAND_PRIORITY_CRITICAL,
      ),
      editor.registerCommand(
        KEY_ARROW_UP_COMMAND,
        (event) => {
          if (!show || filteredItems.length === 0) return false;
          event?.preventDefault();
          setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
          return true;
        },
        COMMAND_PRIORITY_CRITICAL,
      ),
      editor.registerCommand(
        KEY_ENTER_COMMAND,
        (event) => {
          if (!show) return false;
          event?.preventDefault();
          if (filteredItems[selectedIndex]) {
            handleSelect(filteredItems[selectedIndex]);
          }
          return true;
        },
        COMMAND_PRIORITY_CRITICAL,
      ),
      editor.registerCommand(
        KEY_ESCAPE_COMMAND,
        (event) => {
          if (!show) return false;
          event?.preventDefault();
          closeMenu();
          return true;
        },
        COMMAND_PRIORITY_CRITICAL,
      ),
    );
  }, [editor, updateMenu, show, filteredItems, selectedIndex, handleSelect, closeMenu]);

  return show
    ? createPortal(
        <div
          ref={ref}
          className={cn(
            "absolute z-50 w-[260px] overflow-hidden rounded-lg border border-border/70 bg-popover text-popover-foreground shadow-xl shadow-black/10 transition-all duration-150 ease-out",
            isVisible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 -translate-y-1",
          )}
        >
          <div className={cn("flex", position === "top" ? "flex-col-reverse" : "flex-col")}>
            <ScrollArea type="always" className="h-[330px] overscroll-contain">
              <div
                className={cn(
                  "p-1.5 pr-3.5 space-y-0.5",
                  position === "top" && "flex min-h-[330px] flex-col justify-end",
                )}
              >
                {filteredItems.length === 0 ? (
                  <div className="flex h-28 flex-col items-center justify-center rounded-md border border-dashed border-border/80 px-4 text-center">
                    <p className="text-xs font-medium text-foreground">No commands found</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Type heading, list, table, image, or quote.
                    </p>
                  </div>
                ) : (
                  filteredItems.map((item, index) => {
                    const Icon = item.icon;
                    const prevItem = index > 0 ? filteredItems[index - 1] : undefined;
                    const showGroup = !prevItem || prevItem.group !== item.group;

                    return (
                      <Fragment key={item.value}>
                        {showGroup && item.group && (
                          <div className="px-2 pb-1 pt-2 text-[10px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
                            {item.group}
                          </div>
                        )}
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onMouseMove={() => setSelectedIndex(index)}
                          onClick={() => handleSelect(item)}
                          id={item.id}
                          ref={(el) => {
                            itemRefs.current[index] = el;
                          }}
                          className={cn(
                            "flex min-h-9 w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm outline-none transition-colors",
                            index === selectedIndex && "bg-accent/70 text-accent-foreground",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-5 w-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground",
                              index === selectedIndex && "text-foreground",
                            )}
                          >
                            <Icon className="size-5 text-muted-foreground/80" />
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm ml-0.5">{item.label}</span>
                        </button>
                      </Fragment>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </div>
        </div>,
        document.body,
      )
    : null;
}
