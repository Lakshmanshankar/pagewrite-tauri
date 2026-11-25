import type { MdastNode } from "../../types/mdast";
import type { SerializedButtonNode } from "../../types/serialized-lexical";
import { createMdxJsxNode } from "./jsx";

export const convertToButtonNode = (node: SerializedButtonNode): MdastNode => {
  return createMdxJsxNode(
    "Button",
    node.text ? [{ type: "text", value: node.text }] : [],
    {
      link: node.url,
      variant: node.variant,
      target: node.target,
    },
    { variant: "default", target: "_self" },
    "mdxJsxTextElement",
  );
};
