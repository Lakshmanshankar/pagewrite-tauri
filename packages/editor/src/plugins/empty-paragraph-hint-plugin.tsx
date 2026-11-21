import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $isTableCellNode } from "@lexical/table";
import { mergeRegister } from "@lexical/utils";
import { $getSelection, $isElementNode, $isRangeSelection, type ElementNode, type LexicalNode } from "lexical";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { $isImageNode } from "../nodes/image/image-node";

const IS_APPLE = typeof window !== "undefined" && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
const MOD_KEY = IS_APPLE ? "Cmd" : "Ctrl";
const EMPTY_PARAGRAPH_HINT = `Type / for commands or press ${MOD_KEY}+/ for keyboard shortcuts.`;
const HINT_OFFSET_X = 5;

type HintPosition = {
  left: number;
  top: number;
  lineHeight: string;
};

function isInsideExcludedNode(node: LexicalNode): boolean {
  let currentNode: LexicalNode | null = node;

  while (currentNode) {
    if ($isTableCellNode(currentNode)) {
      return true;
    }

    const type = currentNode.getType();
    if (type === "column-container" || type === "column-item") {
      return true;
    }

    currentNode = currentNode.getParent();
  }

  return false;
}

export function EmptyParagraphHintPlugin({ anchorElem }: { anchorElem: HTMLElement | null }) {
  const [editor] = useLexicalComposerContext();
  const [activeParagraphKey, setActiveParagraphKey] = useState<string | null>(null);
  const [hintPosition, setHintPosition] = useState<HintPosition | null>(null);

  useEffect(() => {
    const syncHintState = () => {
      editor.getEditorState().read(() => {
        if (!editor.isEditable()) {
          setActiveParagraphKey(null);
          return;
        }

        const selection = $getSelection();
        if (!$isRangeSelection(selection) || !selection.isCollapsed()) {
          setActiveParagraphKey(null);
          return;
        }

        const anchorNode = selection.anchor.getNode();
        if (isInsideExcludedNode(anchorNode)) {
          setActiveParagraphKey(null);
          return;
        }

        let paragraphNode: ElementNode | null = null;

        if (anchorNode.getType() === "root" && $isElementNode(anchorNode)) {
          const child = anchorNode.getChildAtIndex(selection.anchor.offset);
          if ($isElementNode(child)) {
            paragraphNode = child;
          }
        } else {
          paragraphNode = anchorNode.getTopLevelElementOrThrow();
        }

        if (!paragraphNode) {
          setActiveParagraphKey(null);
          return;
        }

        if (paragraphNode.getType() !== "paragraph") {
          setActiveParagraphKey(null);
          return;
        }

        if (paragraphNode.getTextContent() !== "") {
          setActiveParagraphKey(null);
          return;
        }

        const children = paragraphNode.getChildren();
        const hasImageNode = children.some(
          (child) => child.getType() === "image" || $isImageNode(child) || child.getType() !== "text",
        );
        if (hasImageNode) {
          setActiveParagraphKey(null);
          return;
        }

        setActiveParagraphKey(paragraphNode.getKey());
      });
    };

    syncHintState();

    return mergeRegister(
      editor.registerUpdateListener(() => {
        syncHintState();
      }),
      editor.registerEditableListener(() => {
        syncHintState();
      }),
    );
  }, [editor]);

  useEffect(() => {
    if (!activeParagraphKey || !anchorElem) {
      setHintPosition(null);
      return;
    }

    const syncHintPosition = () => {
      const paragraphElement = editor.getElementByKey(activeParagraphKey);

      if (!(paragraphElement instanceof HTMLElement)) {
        setHintPosition(null);
        return;
      }

      const anchorRect = anchorElem.getBoundingClientRect();
      const paragraphRect = paragraphElement.getBoundingClientRect();
      const paragraphStyles = window.getComputedStyle(paragraphElement);

      setHintPosition({
        left: paragraphRect.left - anchorRect.left,
        top: paragraphRect.top - anchorRect.top,
        lineHeight: paragraphStyles.lineHeight,
      });
    };

    syncHintPosition();
    window.addEventListener("resize", syncHintPosition);
    window.addEventListener("scroll", syncHintPosition, true);

    return () => {
      window.removeEventListener("resize", syncHintPosition);
      window.removeEventListener("scroll", syncHintPosition, true);
    };
  }, [activeParagraphKey, anchorElem, editor]);

  if (!hintPosition || !anchorElem) {
    return null;
  }

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none absolute select-none text-muted-foreground/60"
      style={{
        left: hintPosition.left + HINT_OFFSET_X,
        top: hintPosition.top,
        lineHeight: hintPosition.lineHeight,
      }}
    >
      {EMPTY_PARAGRAPH_HINT}
    </div>,
    anchorElem,
  );
}
