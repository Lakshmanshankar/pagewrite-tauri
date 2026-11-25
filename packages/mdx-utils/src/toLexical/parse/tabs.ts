import type { SerializedLexicalNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type { MDASTAttribute } from "../types";
import { parseAttributes } from "./utils";
import type { SerializedTabItemNode, SerializedTabsContainerNode } from "../../types/serialized-lexical";

export const parseTabs = (
  node: Extract<MdastNode, { type: "mdxJsxFlowElement" }>,
  walkBlockNode: (node: MdastNode) => SerializedLexicalNode[],
): SerializedTabsContainerNode => {
  const attributes = parseAttributes(node.attributes as MDASTAttribute[] | undefined);
  const activeTab = attributes.activeTab || "tab-1";

  return {
    children: node.children.flatMap((child) => walkBlockNode(child)),
    direction: null,
    format: "",
    indent: 0,
    type: "tabs-container",
    version: 1,
    activeTab,
  };
};

export const parseTabItem = (
  node: Extract<MdastNode, { type: "mdxJsxFlowElement" }>,
  walkBlockNode: (node: MdastNode) => SerializedLexicalNode[],
): SerializedTabItemNode => {
  const attributes = parseAttributes(node.attributes as MDASTAttribute[] | undefined);
  const title = attributes.title || "Tab";
  const value = attributes.value || "tab-1";

  return {
    children: node.children.flatMap((child) => walkBlockNode(child)),
    direction: null,
    format: "",
    indent: 0,
    type: "tab-item",
    version: 1,
    title,
    value,
  };
};
