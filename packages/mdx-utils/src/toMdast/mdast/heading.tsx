import type { MdastNode } from "../../types/mdast";
import type { SerializedHeadingNode } from "../../types/serialized-lexical";
import type { ChildNodeParser } from "./types";

export const convertToHeadingNode = (node: SerializedHeadingNode, processNodeChildren: ChildNodeParser): MdastNode => {
  return {
    type: "heading",
    depth: Number(node.tag.replace("h", "")) || 1,
    children: processNodeChildren(node),
    format: node.format,
    indent: node.indent,
  };
};
