import type { SerializedElementNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type { SerializedListItemNode, SerializedListNode } from "../../types/serialized-lexical";
import type { NodeParser, TextNodeParser } from "./types";

const isBlockNode = (node: MdastNode): boolean => {
  return [
    "paragraph",
    "heading",
    "blockquote",
    "list",
    "listItem",
    "code",
    "thematicBreak",
    "mdxJsxFlowElement",
  ].includes(node.type);
};

const getListItemChildren = (
  node: SerializedListItemNode,
  elementNodeParser: NodeParser,
  processTextNode: TextNodeParser,
): MdastNode[] => {
  return node.children
    .map((childNode) => {
      const blockChild = elementNodeParser(childNode as SerializedElementNode);
      if (blockChild && isBlockNode(blockChild)) return blockChild;
      return processTextNode(childNode);
    })
    .filter((c): c is MdastNode => c !== null);
};

export const convertToListNode = (node: SerializedListNode, elementNodeParser: NodeParser): MdastNode => {
  const children = node.children
    .map((childNode) => elementNodeParser(childNode as SerializedElementNode, { listType: node.listType }))
    .filter((c): c is MdastNode => c !== null);

  return {
    type: "list",
    children,
    ordered: node.tag === "ol",
    start: node.tag === "ol" ? node.start : null,
    spread: false,
  };
};

export const convertTolistItemNode = (
  node: SerializedListItemNode,
  listType: SerializedListNode["listType"],
  elementNodeParser: NodeParser,
  processTextNode: TextNodeParser,
): MdastNode => {
  return {
    type: "listItem",
    spread: false,
    checked: listType === "check" ? node.checked : null,
    value: node.value,
    children: getListItemChildren(node, elementNodeParser, processTextNode),
    format: node.format,
    indent: node.indent,
  };
};
