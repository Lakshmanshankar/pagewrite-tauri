import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { DraggableBlockPlugin_EXPERIMENTAL } from "@lexical/react/LexicalDraggableBlockPlugin";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@pagewrite/ui/components/ui/dropdown-menu";
import { $getNearestNodeFromDOMNode } from "lexical";
import { Copy, GripVerticalIcon, Scissors, Trash2 } from "lucide-react";
import { type JSX, useEffect, useRef, useState } from "react";
import { useLexicalClipboard } from "../hooks/use-lexical-clipboard";

const DRAGGABLE_BLOCK_MENU_CLASSNAME = "draggable-block-menu";
const DRAGGABLE_BLOCK_MENU_CONTENT_CLASSNAME = "draggable-block-menu-content";

function isOnMenu(element: HTMLElement): boolean {
  return (
    !!element.closest(`.${DRAGGABLE_BLOCK_MENU_CLASSNAME}`) ||
    !!element.closest(`.${DRAGGABLE_BLOCK_MENU_CONTENT_CLASSNAME}`) ||
    !!element.closest("[data-radix-popper-content-wrapper]")
  );
}

export function DraggableBlockPlugin({ anchorElem }: { anchorElem: HTMLElement | null }): JSX.Element | null {
  const [editor] = useLexicalComposerContext();
  const { copyNode, cutNode } = useLexicalClipboard();

  const menuRef = useRef<HTMLDivElement>(null);
  const targetLineRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const activeElementRef = useRef<HTMLElement | null>(null);
  const [activeElement, setActiveElement] = useState<HTMLElement | null>(null);
  const [isTableNode, setIsTableNode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const menuOpenRef = useRef(menuOpen);
  menuOpenRef.current = menuOpen;

  // Highlight active element when menu is open
  useEffect(() => {
    if (menuOpen && activeElement) {
      activeElement.classList.add("drag-selected-block");
      return () => {
        activeElement.classList.remove("drag-selected-block");
      };
    }
  }, [menuOpen, activeElement]);

  useEffect(() => {
    const menuElem = menuRef.current;
    if (!menuElem) return;

    const handleMouseDown = () => {
      isDraggingRef.current = true;
      menuElem.style.opacity = "1";
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    const handleDragEnd = () => {
      isDraggingRef.current = false;
    };

    const handleDragStart = (e: DragEvent) => {
      const target = e.target as Node | null;
      const dragWrapper = menuElem.parentElement;
      const draggedElem = activeElementRef.current;
      if (!e.dataTransfer || !draggedElem || !anchorElem || !target) return;
      if (target !== dragWrapper && !dragWrapper?.contains(target)) return;

      const dpr = window.devicePixelRatio || 1;
      if (dpr <= 1) return;

      const rect = draggedElem.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const wrapper = document.createElement("div");
      wrapper.style.position = "fixed";
      wrapper.style.top = `${Math.max(0, rect.top)}px`;
      wrapper.style.left = `${Math.max(0, rect.left)}px`;
      wrapper.style.width = `${rect.width / dpr}px`;
      wrapper.style.height = `${rect.height / dpr}px`;
      wrapper.style.overflow = "hidden";
      wrapper.style.pointerEvents = "none";
      wrapper.style.zIndex = "99999";

      const scaleBox = document.createElement("div");
      scaleBox.className = "editor-block";
      scaleBox.style.width = `${rect.width}px`;
      scaleBox.style.height = `${rect.height}px`;
      scaleBox.style.transform = `scale(${1 / dpr})`;
      scaleBox.style.transformOrigin = "top left";

      const clone = draggedElem.cloneNode(true) as HTMLElement;
      clone.style.margin = "0";
      clone.style.width = `${rect.width}px`;
      clone.style.maxWidth = "none";
      clone.style.transform = "none";

      scaleBox.appendChild(clone);
      wrapper.appendChild(scaleBox);
      anchorElem.appendChild(wrapper);

      e.dataTransfer.setDragImage(wrapper, 0, 0);
      setTimeout(() => {
        wrapper.remove();
      }, 0);
    };

    menuElem.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("mouseup", handleMouseUp);
    document.addEventListener("dragstart", handleDragStart);
    document.addEventListener("dragend", handleDragEnd);

    return () => {
      menuElem.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("dragstart", handleDragStart);
      document.removeEventListener("dragend", handleDragEnd);
    };
  }, [anchorElem]);

  const [frozenMenu, setFrozenMenu] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (!menuOpen) {
      setFrozenMenu(null);
    }
  }, [menuOpen]);

  // Close menu on scroll to prevent stale fixed position
  useEffect(() => {
    if (!menuOpen) return;

    const handleScroll = () => {
      setMenuOpen(false);
    };

    // Use capture phase to catch scroll events from any scrollable container
    window.addEventListener("scroll", handleScroll, { passive: true, capture: true });

    return () => {
      window.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, [menuOpen]);

  if (!anchorElem) {
    return null;
  }

  const handleDelete = () => {
    if (!activeElement) return;
    editor.update(() => {
      const node = $getNearestNodeFromDOMNode(activeElement);
      if (node) {
        node.remove();
      }
    });
    setMenuOpen(false);
  };

  const handleCopy = (e: React.PointerEvent) => {
    e.preventDefault();
    if (!activeElement) return;
    copyNode(activeElement);
    setMenuOpen(false);
  };

  const handleCut = (e: React.PointerEvent) => {
    e.preventDefault();
    if (!activeElement) return;
    cutNode(activeElement);
    setMenuOpen(false);
  };

  const handleGripClick = (e: React.MouseEvent) => {
    if (isDraggingRef.current) {
      e.preventDefault();
      return;
    }
    if (menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      setFrozenMenu({ top: rect.top, left: rect.left });
      setMenuOpen(true);
    }
  };

  return (
    <>
      <DraggableBlockPlugin_EXPERIMENTAL
        anchorElem={anchorElem}
        menuRef={menuRef as React.RefObject<HTMLDivElement>}
        targetLineRef={targetLineRef as React.RefObject<HTMLDivElement>}
        onElementChanged={(element) => {
          if (!menuOpenRef.current) {
            activeElementRef.current = element;
            setActiveElement(element);

            // Dynamically position the handle to follow block indentation
            if (element && menuRef.current && anchorElem) {
              const activeRect = element.getBoundingClientRect();
              const anchorRect = anchorElem.getBoundingClientRect();
              const indentX = activeRect.left - anchorRect.left;
              // Bridge the gap: container is 32px wide, so offsetting by 32px ensures its right edge exactly touches the text block
              menuRef.current.style.left = `${indentX - 32}px`;
            }

            if (element) {
              editor.read(() => {
                const node = $getNearestNodeFromDOMNode(element);
                const nodeType = node?.getType();
                setIsTableNode(nodeType === "table");
              });
            } else {
              setIsTableNode(false);
            }
          }
        }}
        menuComponent={
          // biome-ignore lint/a11y/noStaticElementInteractions: draggable block menu
          <div
            ref={menuRef}
            onClick={handleGripClick}
            className={`draggable-block-menu group absolute top-0 cursor-grab py-0.5 flex justify-start active:cursor-grabbing ${frozenMenu ? "!opacity-0 !pointer-events-none" : "opacity-0"}`}
            style={{
              width: "32px",
              pointerEvents: frozenMenu ? "none" : "auto",
            }}
          >
            <div className="rounded-sm px-px transition-colors duration-200 group-hover:bg-gray-100 dark:group-hover:bg-neutral-900">
              <GripVerticalIcon className="size-6 opacity-30" />
            </div>
          </div>
        }
        targetLineComponent={
          <div
            ref={targetLineRef}
            className="bg-blue-400 dark:bg-blue-600 pointer-events-none absolute top-0 left-0 right-0 mx-auto h-1 opacity-0 will-change-transform"
            style={{ maxWidth: "var(--editor-max-width, 680px)" }}
          />
        }
        isOnMenu={isOnMenu}
      />

      {/* FROZEN HANDLE & MENU */}
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <div
            className="fixed cursor-grab rounded-sm px-px mr-2 py-0.5 hover:bg-gray-100 dark:hover:bg-neutral-900 z-[9999]"
            style={{
              top: frozenMenu ? frozenMenu.top : -10000,
              left: frozenMenu ? frozenMenu.left : -10000,
              pointerEvents: frozenMenu ? "auto" : "none",
              opacity: frozenMenu ? 1 : 0,
            }}
          >
            <GripVerticalIcon className="size-6 opacity-30" />
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          side="left"
          className={`w-48 px-0 py-1 rounded-none z-[9999] ${DRAGGABLE_BLOCK_MENU_CONTENT_CLASSNAME}`}
        >
          {!isTableNode && (
            <DropdownMenuItem onPointerDown={handleCut} onClick={(e) => e.preventDefault()}>
              <Scissors className="mr-2 h-4 w-4" />
              <span>Cut Block</span>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onPointerDown={handleCopy} onClick={(e) => e.preventDefault()}>
            <Copy className="mr-2 h-4 w-4" />
            <span>Copy Block</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleDelete} className="text-destructive focus:text-destructive">
            <Trash2 className="mr-2 h-4 w-4" />
            <span>Delete Block</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <style>{`
        .draggable-block-menu {
          will-change: transform, opacity;
          transition:
            transform 140ms ease-in-out,
            left 140ms ease-in-out,
            opacity 160ms ease-in-out;
        }
        .drag-selected-block {
          position: relative;
        }
        .drag-selected-block::after {
          content: "";
          position: absolute;
          inset: -2px;
          background-color: var(--color-accent-blue, #3b82f6);
          opacity: 0.15;
          pointer-events: none;
          z-index: 50;
          border-radius: 4px;
        }
        .ai-refactoring-block {
          position: relative;
        }
        .ai-refactoring-block::after {
          content: "";
          position: absolute;
          inset: -2px;
          border-radius: 4px;
          background: linear-gradient(90deg, #c084fc, #818cf8, #c084fc);
          background-size: 200% 200%;
          animation: ai-pulse 2s ease infinite;
          opacity: 0.35;
          pointer-events: none;
          z-index: 50;
        }
        @keyframes ai-pulse {
          0% { background-position: 0% 50%; opacity: 0.2; }
          50% { background-position: 100% 50%; opacity: 0.45; }
          100% { background-position: 0% 50%; opacity: 0.2; }
        }
      `}</style>
    </>
  );
}
