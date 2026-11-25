import type { SerializedLexicalNode } from "lexical";
import type { MDASTTableNode, MDASTTableRowNode, MdastNode } from "../../types/mdast";
import { createParagraphNode } from "../helper";
import type { InlineWalker } from "./types";

type SerializedTableNode = SerializedLexicalNode & {
  children: SerializedLexicalNode[];
  colWidths?: number[];
  frozenColumnCount?: number;
  frozenRowCount?: number;
  rowStriping?: boolean;
  type: "table";
};

type SerializedTableRowNode = SerializedLexicalNode & {
  children: SerializedLexicalNode[];
  height?: number;
  type: "tablerow";
};

type SerializedTableCellNode = SerializedLexicalNode & {
  backgroundColor?: string | null;
  children: SerializedLexicalNode[];
  colSpan?: number;
  headerState: number;
  rowSpan?: number;
  type: "tablecell";
  verticalAlign?: string;
  width?: number;
};

const TABLE_HEADER_ROW = 1;

const createTableCellNode = (children: MdastNode[], headerState: number, walkInlineNode: InlineWalker) =>
  ({
    backgroundColor: null,
    children: [createParagraphNode(children.flatMap((child) => walkInlineNode(child, { format: 0 })))],
    colSpan: 1,
    direction: null,
    format: "",
    headerState,
    indent: 0,
    rowSpan: 1,
    type: "tablecell",
    version: 1,
  }) as SerializedTableCellNode;

const createTableRowNode = (node: MDASTTableRowNode, rowIndex: number, walkInlineNode: InlineWalker) =>
  ({
    children: node.children.map((cell) =>
      createTableCellNode(cell.children, rowIndex === 0 ? TABLE_HEADER_ROW : 0, walkInlineNode),
    ),
    direction: null,
    format: "",
    indent: 0,
    type: "tablerow",
    version: 1,
  }) as SerializedTableRowNode;

export const createTableNode = (node: MDASTTableNode, walkInlineNode: InlineWalker) =>
  ({
    children: node.children.map((row, rowIndex) => createTableRowNode(row, rowIndex, walkInlineNode)),
    colWidths: node.colWidths ? Array.from(node.colWidths) : undefined,
    direction: null,
    format: "",
    indent: 0,
    type: "table",
    version: 1,
  }) as SerializedTableNode;
