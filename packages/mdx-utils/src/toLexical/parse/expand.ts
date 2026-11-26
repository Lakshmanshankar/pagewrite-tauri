import type { SerializedLexicalNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type { MDASTAttribute } from "../types";
import { parseAttributes } from "./utils";
import type { SerializedExpandNode } from "../../types/serialized-lexical";

export const createExpandNode = (
  node: Extract<MdastNode, { type: "mdxJsxFlowElement" }>,
  walkBlockNode: (node: MdastNode) => SerializedLexicalNode[],
): SerializedExpandNode => {
  const attributes = parseAttributes(node.attributes as MDASTAttribute[] | undefined);
  const title = attributes.title || "Expand";
  const open = attributes.open === "true" || attributes.open === (true as any);

  return {
    children: node.children.flatMap((child) => walkBlockNode(child)),
    direction: null,
    format: "",
    indent: 0,
    type: "expand",
    version: 1,
    title,
    open,
  };
};
