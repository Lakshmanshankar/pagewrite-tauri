import { $isCodeNode } from "@lexical/code";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { mergeRegister } from "@lexical/utils";
import { $getSelection, $isRangeSelection } from "lexical";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const POPOVER_WIDTH = 282;
const SELECTION_DELAY_MS = 200;

export const FloatMenu = ({ children, delay = SELECTION_DELAY_MS }: { children: ReactNode; delay?: number }) => {
  const [editor] = useLexicalComposerContext();
  const [show, setShow] = useState(false);
  const [anchorPosition, setAnchorPosition] = useState({
    top: 0,
    left: 0,
  });
  const anchorRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRichTextEnabled = true;

  const clearDelayTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const isInteractingWithMenu = useCallback(() => {
    if (anchorRef.current?.contains(document.activeElement)) {
      return true;
    }
    const openPopover = document.querySelector(
      '#link-editor-banner, #link-editor-popover-content, [data-slot="popover-content"], [data-slot="select-content"]',
    );
    return openPopover !== null;
  }, []);

  const updateToolbar = useCallback(() => {
    if (!isRichTextEnabled || !editor.isEditable()) {
      clearDelayTimeout();
      setShow(false);
      return;
    }

    if (isInteractingWithMenu()) {
      return;
    }

    const selection = $getSelection();
    if ($isRangeSelection(selection)) {
      const anchorNode = selection.anchor.getNode();
      const anchorParent = anchorNode?.getParent();
      if ($isCodeNode(anchorParent) || $isCodeNode(anchorNode)) {
        clearDelayTimeout();
        setShow(false);
        return;
      }

      if (!selection.isCollapsed()) {
        const domSelection = window.getSelection();
        if (domSelection && domSelection.rangeCount > 0) {
          const domRange = domSelection.getRangeAt(0);

          const rects = domRange.getClientRects();
          const rect = rects[0];
          if (rect && (rect.width > 0 || rect.height > 0)) {
            const leftPosition = rect.left + window.scrollX - POPOVER_WIDTH * 0.2;
            setAnchorPosition({
              top: rect.top + window.scrollY - 50,
              left: leftPosition,
            });

            clearDelayTimeout();
            timeoutRef.current = setTimeout(() => {
              setShow(true);
              timeoutRef.current = null;
            }, delay);
            return;
          }
        }
      }
    }

    clearDelayTimeout();
    setShow(false);
  }, [editor, isRichTextEnabled, delay, clearDelayTimeout, isInteractingWithMenu]);

  useEffect(() => {
    return () => {
      clearDelayTimeout();
    };
  }, [clearDelayTimeout]);

  useEffect(() => {
    return mergeRegister(
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          updateToolbar();
        });
      }),
      editor.registerEditableListener((editable) => {
        if (!editable) {
          clearDelayTimeout();
          setShow(false);
        } else {
          editor.getEditorState().read(() => {
            updateToolbar();
          });
        }
      }),
    );
  }, [editor, updateToolbar, clearDelayTimeout]);

  return createPortal(
    <div
      ref={anchorRef}
      style={{
        top: anchorPosition.top,
        left: anchorPosition.left - 60,
        display: show ? "block" : "none",
      }}
      className="absolute z-50 flex items-center gap-1 rounded-lg bg-popover border border-accent shadow-lg p-1 pr-1"
    >
      <div ref={popoverRef} className="flex items-end flex-1">
        {children}
      </div>
    </div>,
    document.body,
  );
};
