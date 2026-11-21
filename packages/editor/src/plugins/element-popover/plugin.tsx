import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@pagewrite/ui/components/ui/dropdown-menu";
import { Popover, PopoverAnchor, PopoverContent } from "@pagewrite/ui/components/ui/popover";
import { cn } from "@pagewrite/ui/lib/utils";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { mergeRegister } from "@lexical/utils";
import {
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_EDITOR,
  ElementNode,
  type LexicalNode,
} from "lexical";
import { EllipsisVertical } from "lucide-react";
import { type CSSProperties, type ReactNode, useCallback, useEffect, useState } from "react";
import { getElementPopoverConfig } from "./registry";
import { OPEN_ELEMENT_POPOVER_COMMAND, type OpenElementPopoverPayload } from "./types";

type ActiveElementPopover = OpenElementPopoverPayload & {
  configNodeType: string;
};

const OVERLAY_TRIGGER_NODE_TYPES = new Set(["table", "tabs-container"]);

function getTargetElement(target: EventTarget | null): Element | null {
  if (target instanceof Element) {
    return target;
  }

  if (target instanceof Text) {
    return target.parentElement;
  }

  return null;
}

export function ElementPopoverPlugin() {
  const [editor] = useLexicalComposerContext();
  const [activePopover, setActivePopover] = useState<ActiveElementPopover | null>(null);
  const [overlayTrigger, setOverlayTrigger] = useState<ActiveElementPopover | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const closePopover = useCallback(() => {
    setIsOpen(false);
    setActivePopover(null);
  }, []);

  const resolvePopoverTargetFromNode = useCallback(
    (node: LexicalNode | null): ActiveElementPopover | null => {
      let nextPopover: ActiveElementPopover | null = null;

      editor.read(() => {
        let lexicalNode = node;

        while (lexicalNode) {
          if (lexicalNode instanceof ElementNode) {
            const config = getElementPopoverConfig(lexicalNode);
            if (config) {
              const nodeElement = editor.getElementByKey(lexicalNode.getKey());
              if (nodeElement) {
                nextPopover = {
                  nodeKey: lexicalNode.getKey(),
                  nodeType: lexicalNode.getType(),
                  anchorRect: nodeElement.getBoundingClientRect(),
                  configNodeType: config.nodeType,
                };
              }
              return;
            }
          }

          lexicalNode = lexicalNode.getParent();
        }
      });

      return nextPopover;
    },
    [editor],
  );

  const resolvePopoverTarget = useCallback(
    (target: EventTarget | null): ActiveElementPopover | null => {
      const elementTarget = getTargetElement(target);
      if (!elementTarget) {
        return null;
      }

      let lexicalNode: LexicalNode | null = null;
      editor.read(() => {
        lexicalNode = $getNearestNodeFromDOMNode(elementTarget);
      });

      return resolvePopoverTargetFromNode(lexicalNode);
    },
    [editor, resolvePopoverTargetFromNode],
  );

  useEffect(() => {
    return mergeRegister(
      editor.registerCommand(
        OPEN_ELEMENT_POPOVER_COMMAND,
        ({ nodeKey, nodeType, anchorRect }) => {
          let didOpen = false;

          editor.read(() => {
            const node = $getNodeByKey(nodeKey);

            if (!(node instanceof ElementNode)) {
              return;
            }

            const config = getElementPopoverConfig(node);
            if (!config) {
              return;
            }

            setActivePopover({
              nodeKey,
              nodeType,
              anchorRect,
              configNodeType: config.nodeType,
            });
            setIsOpen(true);
            didOpen = true;
          });

          return didOpen;
        },
        COMMAND_PRIORITY_EDITOR,
      ),
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          const selection = $getSelection();

          if (!$isRangeSelection(selection)) {
            setOverlayTrigger((currentTrigger) => {
              if (currentTrigger && OVERLAY_TRIGGER_NODE_TYPES.has(currentTrigger.configNodeType) && !isOpen) {
                return null;
              }
              return currentTrigger;
            });
            return;
          }

          const nextPopover = resolvePopoverTargetFromNode(selection.anchor.getNode());
          if (!nextPopover || !OVERLAY_TRIGGER_NODE_TYPES.has(nextPopover.configNodeType)) {
            setOverlayTrigger((currentTrigger) => {
              if (currentTrigger && OVERLAY_TRIGGER_NODE_TYPES.has(currentTrigger.configNodeType) && !isOpen) {
                return null;
              }
              return currentTrigger;
            });
            return;
          }

          setOverlayTrigger((currentTrigger) => {
            if (
              currentTrigger &&
              currentTrigger.nodeKey === nextPopover.nodeKey &&
              currentTrigger.anchorRect.top === nextPopover.anchorRect.top &&
              currentTrigger.anchorRect.left === nextPopover.anchorRect.left
            ) {
              return currentTrigger;
            }

            return nextPopover;
          });
        });
      }),
      editor.registerRootListener((root, prevRoot) => {
        if (prevRoot) {
          prevRoot.removeEventListener("click", handleRootClick);
        }

        if (root) {
          root.addEventListener("click", handleRootClick);
        }
      }),
    );

    function handleRootClick(event: MouseEvent) {
      const root = editor.getRootElement();
      const target = getTargetElement(event.target);
      if (!root || !target) {
        return;
      }
      const triggerElement = target.closest("[data-element-popover-trigger]") as HTMLElement | null;
      if (!triggerElement || !root.contains(triggerElement)) {
        return;
      }

      const popoverRoot = triggerElement.closest("[data-element-popover-root]") as HTMLElement | null;
      if (!popoverRoot) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const nextPopover = resolvePopoverTarget(popoverRoot);

      if (nextPopover) {
        nextPopover.anchorRect = triggerElement.getBoundingClientRect();
        setActivePopover(nextPopover);
        setIsOpen(true);
      }
    }
  }, [editor, isOpen, resolvePopoverTarget, resolvePopoverTargetFromNode]);

  useEffect(() => {
    const handleScroll = (event: Event) => {
      const target = getTargetElement(event.target);
      if (
        target?.closest("[data-slot='popover-content']") ||
        target?.closest("[data-slot='dropdown-menu-content']") ||
        target?.closest("[data-slot='dropdown-menu-sub-content']")
      ) {
        return;
      }

      if (isOpen) {
        closePopover();
      }

      setOverlayTrigger((currentTrigger) => {
        if (!currentTrigger || !OVERLAY_TRIGGER_NODE_TYPES.has(currentTrigger.configNodeType)) {
          return currentTrigger;
        }

        const nodeElement = editor.getElementByKey(currentTrigger.nodeKey);
        if (!nodeElement) {
          return null;
        }

        return {
          ...currentTrigger,
          anchorRect: nodeElement.getBoundingClientRect(),
        };
      });
    };
    const handleResize = () => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.closest("[data-slot='popover-content']") ||
          activeEl.closest("[data-slot='dropdown-menu-content']") ||
          activeEl.closest("[data-slot='dropdown-menu-sub-content']"))
      ) {
        return;
      }

      if (isOpen) {
        closePopover();
      }

      setOverlayTrigger((currentTrigger) => {
        if (!currentTrigger || !OVERLAY_TRIGGER_NODE_TYPES.has(currentTrigger.configNodeType)) {
          return currentTrigger;
        }

        const nodeElement = editor.getElementByKey(currentTrigger.nodeKey);
        if (!nodeElement) {
          return null;
        }

        return {
          ...currentTrigger,
          anchorRect: nodeElement.getBoundingClientRect(),
        };
      });
    };

    document.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleResize);

    return () => {
      document.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [closePopover, editor, isOpen]);

  useEffect(() => {
    if (!activePopover || !isOpen) {
      return;
    }

    let isValid = true;

    editor.read(() => {
      const node = $getNodeByKey(activePopover.nodeKey);
      if (!(node instanceof ElementNode) || !getElementPopoverConfig(node)) {
        isValid = false;
      }
    });

    if (!isValid) {
      closePopover();
      setOverlayTrigger(null);
    }
  }, [activePopover, closePopover, editor, isOpen]);

  let content: ReactNode = null;
  let contentClassName: string | undefined;
  let configType: "popover" | "dropdown" | undefined;
  let anchorStyle: CSSProperties | null = null;
  if (activePopover) {
    editor.read(() => {
      const node = $getNodeByKey(activePopover.nodeKey);
      if (!(node instanceof ElementNode)) {
        return;
      }

      const config = getElementPopoverConfig(node);
      if (!config) {
        return;
      }

      content = config.renderContent({
        nodeKey: activePopover.nodeKey,
        editor,
        close: closePopover,
      });
      contentClassName = config.contentClassName;
      configType = config.type;
    });

    anchorStyle = {
      position: "fixed",
      top: activePopover.anchorRect.top,
      left: activePopover.anchorRect.left,
      width: activePopover.anchorRect.width,
      height: activePopover.anchorRect.height,
      pointerEvents: "none",
    };
  }

  const visibleOverlayTrigger =
    overlayTrigger && OVERLAY_TRIGGER_NODE_TYPES.has(overlayTrigger.configNodeType)
      ? overlayTrigger
      : activePopover && OVERLAY_TRIGGER_NODE_TYPES.has(activePopover.configNodeType)
        ? activePopover
        : null;

  const overlayTriggerStyle: CSSProperties | undefined = visibleOverlayTrigger
    ? {
        position: "fixed",
        top: visibleOverlayTrigger.anchorRect.top + 6,
        left: visibleOverlayTrigger.anchorRect.right - 34,
        zIndex: 40,
      }
    : undefined;

  return (
    <>
      {visibleOverlayTrigger && overlayTriggerStyle ? (
        // biome-ignore lint/a11y/noStaticElementInteractions: code block overlay trigger is intentionally rendered as a span outside the editable DOM
        <span
          data-element-popover-overlay-trigger="true"
          style={overlayTriggerStyle}
          className="bg-background/90 text-muted-foreground hover:bg-accent hover:text-accent-foreground inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border shadow-sm backdrop-blur-xs"
          onMouseDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setActivePopover({
              ...visibleOverlayTrigger,
              anchorRect: (event.currentTarget as HTMLElement).getBoundingClientRect(),
            });
            setIsOpen(true);
          }}
        >
          <EllipsisVertical size={14} strokeWidth={2.5} />
        </span>
      ) : null}

      {activePopover && anchorStyle ? (
        configType === "dropdown" ? (
          <DropdownMenu
            open={isOpen}
            onOpenChange={(nextOpen) => {
              setIsOpen(nextOpen);
              if (!nextOpen) {
                setActivePopover(null);
              }
            }}
          >
            <DropdownMenuTrigger asChild>
              <div style={anchorStyle} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="bottom" className={cn("w-auto min-w-[200px] p-3", contentClassName)}>
              {content}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Popover
            open={isOpen}
            onOpenChange={(nextOpen) => {
              setIsOpen(nextOpen);
              if (!nextOpen) {
                setActivePopover(null);
              }
            }}
          >
            <PopoverAnchor asChild>
              <div style={anchorStyle} />
            </PopoverAnchor>
            <PopoverContent align="end" side="bottom" className={cn("w-auto min-w-[200px] p-3", contentClassName)}>
              {content}
            </PopoverContent>
          </Popover>
        )
      ) : null}
    </>
  );
}
