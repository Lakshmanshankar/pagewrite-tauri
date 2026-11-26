import type { SerializedContactFormNode } from "../../types/serialized-lexical";
import type { MdastNode } from "../../types/mdast";

export const convertToContactFormNode = (node: SerializedContactFormNode): MdastNode => {
  const attributes = [];

  if (node.visibleLinks && node.visibleLinks.length > 0) {
    attributes.push({
      type: "mdxJsxAttribute" as const,
      name: "visibleLinks",
      value: node.visibleLinks.join(","),
    });
  }

  return {
    type: "mdxJsxFlowElement",
    name: "ContactForm",
    attributes,
    children: [],
  };
};
