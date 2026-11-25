import type { MDASTTableCellNode, MDASTTableNode, MDASTTableRowNode, MdastNode } from "../../types/mdast";
import type {
  SerializedTableCellNode,
  SerializedTableNode,
  SerializedTableRowNode,
} from "../../types/serialized-lexical";
import { processTextNode } from "./parser";

const cellToMdastChildren = (cell: SerializedTableCellNode): MdastNode[] => {
  return cell.children.flatMap((child) => {
    if (child.type === "paragraph" && "children" in child && Array.isArray(child.children)) {
      return child.children.map(processTextNode);
    }

    if (child.type === "linebreak") return [{ type: "text", value: " " } as MdastNode];
    return [processTextNode(child)];
  });
};

const convertToTableCellNode = (node: SerializedTableCellNode): MDASTTableCellNode => ({
  type: "tableCell",
  children: cellToMdastChildren(node),
});

const convertToTableRowNode = (node: SerializedTableRowNode): MDASTTableRowNode => ({
  type: "tableRow",
  children: node.children.map((child) => convertToTableCellNode(child as SerializedTableCellNode)),
});

export const convertToTableNode = (node: SerializedTableNode): MDASTTableNode => ({
  type: "table",
  align: [],
  colWidths: node.colWidths ? Array.from(node.colWidths) : undefined,
  children: node.children.map((child) => convertToTableRowNode(child as SerializedTableRowNode)),
});
