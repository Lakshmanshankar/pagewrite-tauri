import type { MdastNode } from "../../types/mdast";
import type { SerializedHeadingNode } from "../../types/serialized-lexical";
import type { InlineWalker } from "./types";

export const createHeadingNode = (
  tag: string,
  children: MdastNode[],
  inlineWalker: InlineWalker,
  format = "",
  indent = 0,
) => {
  return {
    children: children.flatMap((child) => inlineWalker(child, { format: 0 })),
    direction: null,
    format,
    indent,
    type: "heading",
    version: 1,
    tag,
  } as SerializedHeadingNode;
};
