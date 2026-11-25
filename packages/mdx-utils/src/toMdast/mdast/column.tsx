import type { SerializedElementNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import { createMdxJsxNode } from "./jsx";
import type { NodeParser } from "./types";

type SerializedColumnContainerNode = SerializedElementNode & { layout: string };

export const convertToColumnNode = (node: SerializedColumnContainerNode, elementNodeParser: NodeParser): MdastNode => {
  const children = node.children
    .map((childNode) => convertToColumnItemNode(childNode as SerializedElementNode, elementNodeParser))
    .filter((c): c is MdastNode => c !== null);

  return createMdxJsxNode(
    "Columns",
    children,
    {
      template: node.layout,
    },
    { indent: 0, direction: null, format: "" },
  );
};

export const convertToColumnItemNode = (node: SerializedElementNode, elementNodeParser: NodeParser): MdastNode => {
  const children = node.children
    .map((childNode) => elementNodeParser(childNode as SerializedElementNode))
    .filter((c): c is MdastNode => c !== null);

  return createMdxJsxNode("ColumnItem", children, {}, { indent: 0, direction: null, format: "" });
};
