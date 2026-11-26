import type { SerializedParagraphNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type { ChildNodeParser } from "./types";

export const convertToPargraphNode = (
  node: SerializedParagraphNode,
  processNodeChildren: ChildNodeParser,
): MdastNode => {
  return {
    type: "paragraph",
    children: processNodeChildren(node),
    format: node.format,
    indent: node.indent,
  };
};
