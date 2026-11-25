import type { SerializedElementNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type { SerializedExpandNode } from "../../types/serialized-lexical";
import { createMdxJsxNode } from "./jsx";
import type { NodeParser } from "./types";

export const convertToExpandNode = (node: SerializedExpandNode, elementNodeParser: NodeParser): MdastNode => {
  const children = node.children
    .map((childNode) => elementNodeParser(childNode as SerializedElementNode))
    .filter((c): c is MdastNode => c !== null);

  return createMdxJsxNode(
    "Expand",
    children,
    {
      title: node.title,
      open: node.open ? "true" : "false",
      direction: node.direction,
      format: node.format,
      indent: node.indent,
    },
    { indent: 0, direction: null, format: "" },
  );
};
