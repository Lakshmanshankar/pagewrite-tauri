import type { SerializedElementNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type { ChildNodeParser } from "./types";

const wrapInlineChildrenAsParagraph = (children: MdastNode[]): MdastNode[] => {
  if (children.length === 0) return [];
  return [{ type: "paragraph", children }];
};

export const convertToBlockQuoteNode = (
  node: SerializedElementNode,
  processNodeChildren: ChildNodeParser,
): MdastNode => {
  return {
    type: "blockquote",
    children: wrapInlineChildrenAsParagraph(processNodeChildren(node)),
  };
};
