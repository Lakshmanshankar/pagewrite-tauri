import type { CalloutVariant, MdastNode } from "../../types/mdast";
import type { SerializedCalloutNode, SerializedLexicalNode } from "../../types/serialized-lexical";
import type { MDASTAttribute } from "../types";
import { parseAttributes } from "./utils";

type CalloutJsxLikeNode = {
  type: "mdxJsxTextElement" | "mdxJsxFlowElement";
  name: string;
  attributes?: unknown[];
  children: MdastNode[];
};

const isValidCalloutVariant = (variant: unknown): variant is CalloutVariant => {
  return ["info", "warning", "error", "success", "note", "tip", "custom"].includes(variant as CalloutVariant);
};

export const createCalloutNode = (
  node: CalloutJsxLikeNode,
  walkBlockNode: (child: MdastNode) => SerializedLexicalNode[],
): SerializedCalloutNode => {
  const attributes = parseAttributes(node.attributes as MDASTAttribute[] | undefined);
  const variant = isValidCalloutVariant(attributes.variant) ? attributes.variant : "info";

  return {
    children: node.children.flatMap((child) => walkBlockNode(child)),
    direction: null,
    format: "",
    icon: attributes.icon || "💡",
    indent: 0,
    type: "callout-container",
    variant,
    version: 1,
  };
};
