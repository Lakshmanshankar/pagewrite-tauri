import type { SerializedLexicalNode } from "lexical";
import { createCodeHighlightNode, createCodeNode, createLineBreakNode } from "../helper";

export const createCodeBlockNode = (language: string, value: string) => {
  const lines = value.split("\n");
  const children: SerializedLexicalNode[] = [];

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? "";
    children.push(createCodeHighlightNode(line));
    if (index < lines.length - 1) {
      children.push(createLineBreakNode());
    }
  }

  return createCodeNode(children, language);
};
