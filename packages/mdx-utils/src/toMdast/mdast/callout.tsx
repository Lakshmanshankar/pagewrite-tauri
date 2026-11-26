import type { SerializedElementNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type { SerializedCalloutNode } from "../../types/serialized-lexical";
import { createMdxJsxNode } from "./jsx";
import type { NodeParser } from "./types";

export const convertToCalloutNode = (node: SerializedCalloutNode, elementNodeParser: NodeParser): MdastNode => {
  const children = node.children
    .map((childNode) => elementNodeParser(childNode as SerializedElementNode))
    .filter((c): c is MdastNode => c !== null);

  return createMdxJsxNode(
    "Callout",
    children,
    {
      direction: node.direction,
      format: node.format,
      indent: node.indent,
      icon: node.icon,
      variant: node.variant,
    },
    { indent: 0, direction: null, format: "" },
  );
};
