import type { SerializedElementNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type { SerializedTabItemNode, SerializedTabsContainerNode } from "../../types/serialized-lexical";
import { createMdxJsxNode } from "./jsx";
import type { NodeParser } from "./types";

export const createMdastTabs = (node: SerializedTabsContainerNode, elementNodeParser: NodeParser): MdastNode => {
  const children = node.children
    .map((childNode) => elementNodeParser(childNode as SerializedElementNode))
    .filter((c): c is MdastNode => c !== null);

  return createMdxJsxNode(
    "Tabs",
    children,
    {
      activeTab: node.activeTab,
      direction: node.direction,
      format: node.format,
      indent: node.indent,
    },
    { indent: 0, direction: null, format: "" },
  );
};

export const createMdastTabItem = (node: SerializedTabItemNode, elementNodeParser: NodeParser): MdastNode => {
  const children = node.children
    .map((childNode) => elementNodeParser(childNode as SerializedElementNode))
    .filter((c): c is MdastNode => c !== null);

  return createMdxJsxNode(
    "TabItem",
    children,
    {
      title: node.title,
      value: node.value,
      direction: node.direction,
      format: node.format,
      indent: node.indent,
    },
    { indent: 0, direction: null, format: "" },
  );
};
