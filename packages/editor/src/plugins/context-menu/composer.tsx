import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNearestNodeFromDOMNode, type LexicalNode, type NodeKey } from "lexical";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface ContextMenuComposerProps {
  children: (nodeKey: NodeKey | null) => ReactNode;
  offset?: { x: number; y: number };
}

function getTopLevelNode(node: LexicalNode): LexicalNode {
  let currentNode = node;
  let parentNode = currentNode.getParent();

  while (parentNode && parentNode.getParent() !== null) {
    currentNode = parentNode;
    parentNode = currentNode.getParent();
  }

  return currentNode;
}

export const ContextMenuComposer = ({ children, offset = { x: 0, y: 0 } }: ContextMenuComposerProps) => {
  const [editor] = useLexicalComposerContext();

  const [show, setShow] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [clickedNodeKey, setClickedNodeKey] = useState<NodeKey | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      let nodeKey: NodeKey | null = null;

      editor.read(() => {
        const nearestNode = $getNearestNodeFromDOMNode(e.target as Element);
        nodeKey = nearestNode ? getTopLevelNode(nearestNode).getKey() : null;
      });

      if (!nodeKey) {
        setShow(false);
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let left = e.clientX + offset.x;
      let top = e.clientY + offset.y;

      requestAnimationFrame(() => {
        if (!menuRef.current) return;

        const rect = menuRef.current.getBoundingClientRect();

        if (left + rect.width > viewportWidth) {
          left = viewportWidth - rect.width - 10;
        }
        if (top + rect.height > viewportHeight) {
          top = viewportHeight - rect.height - 10;
        }

        if (left < 10) left = 10;
        if (top < 10) top = 10;

        setPosition({ top, left });
      });

      setPosition({ top, left });
      setClickedNodeKey(nodeKey);
      setShow(true);
    };

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target instanceof Node ? e.target : null;
      const targetElement = target instanceof Element ? target : (target?.parentElement ?? null);

      if (
        targetElement?.closest("[data-slot='popover-content']") ||
        targetElement?.closest("[data-slot='popover-trigger']")
      ) {
        return;
      }

      if (menuRef.current && !menuRef.current.contains(target)) {
        setShow(false);
      }
    };

    const handleScroll = (e: Event) => {
      const target = e.target instanceof Node ? e.target : null;
      const targetElement = target instanceof Element ? target : (target?.parentElement ?? null);

      if (targetElement?.closest("[data-slot='popover-content']")) {
        return;
      }

      setShow(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShow(false);
    };

    return editor.registerRootListener((root, prevRoot) => {
      if (prevRoot) {
        prevRoot.removeEventListener("contextmenu", handleContextMenu);
        document.removeEventListener("mousedown", handleClickOutside);
        document.removeEventListener("scroll", handleScroll, true);
        document.removeEventListener("keydown", handleKeyDown);
      }

      if (root) {
        root.addEventListener("contextmenu", handleContextMenu);
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("scroll", handleScroll, true);
        document.addEventListener("keydown", handleKeyDown);
      }
    });
  }, [editor, offset.x, offset.y]);

  if (!show) return null;

  return createPortal(
    // biome-ignore lint/a11y/noStaticElementInteractions: <context menu plugin>
    <div
      ref={menuRef}
      style={{
        position: "fixed",
        top: position.top,
        left: position.left,
        zIndex: 9999,
      }}
      className="rounded-lg border border-accent bg-popover shadow-lg"
      onClick={(e) => e.stopPropagation()}
    >
      {children(clickedNodeKey)}
    </div>,
    document.body,
  );
};
