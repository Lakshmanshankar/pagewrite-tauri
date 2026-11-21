import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import type { LexicalNode } from "lexical";
import { useMemo } from "react";

export function useLexicalNodePath(node: LexicalNode | null) {
  const [editor] = useLexicalComposerContext();

  return useMemo(() => {
    if (!node) return [];
    const path: LexicalNode[] = [];
    editor.read(() => {
      let current: LexicalNode | null = node;
      while (current) {
        path.push(current);
        current = current.getParent();
      }
    });
    return path;
  }, [editor, node]);
}

export const isInsideList = (path: LexicalNode[], type: string) => path.some((n) => n.getType() === type);
