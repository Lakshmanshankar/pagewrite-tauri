import type { SerializedElementNode, SerializedLexicalNode } from "lexical";
import type { CalloutVariant } from "./mdast";

export type { SerializedElementNode, SerializedLexicalNode } from "lexical";
export type SerializedRootNode = SerializedElementNode & {
  type: "root";
  children: Array<SerializedLexicalNode>;
};

export type SerializedLinkNode = SerializedElementNode & {
  target: string | null;
  url: string | null;
  title: string | null;
  rel: string | null;
};

export type SerializedCalloutNode = SerializedElementNode & {
  type: "callout-container";
  variant: CalloutVariant;
  icon: string;
};

export type SerializedImageNode = SerializedLexicalNode & {
  type: "image";
  altText: string | null;
  caption: string | null;
  height: number | null;
  maxWidth: number | null;
  src: string | null;
  darkModeSrc: string | null;
  width: number | null;
  alignment: string | null;
};

export type SerializedHeadingNode = SerializedElementNode & {
  tag: string;
};

export type SerializedListNode = SerializedElementNode & {
  type: "list";
  start: number;
  listType: "number" | "bullet" | "check";
  tag: "ul" | "ol";
};

export type SerializedListItemNode = SerializedElementNode & {
  type: "listitem";
  checked: boolean;
  value: number;
};

export type SerializedCodeBlockNode = SerializedElementNode & {
  type: "code" | "code-block";
  lang?: string | null;
  language?: string | null;
};

export type SerializedTableNode = SerializedElementNode & {
  type: "table";
  children: SerializedTableRowNode[];
  colWidths?: readonly number[];
  frozenColumnCount?: number;
  frozenRowCount?: number;
  rowStriping?: boolean;
};

export type SerializedTableRowNode = SerializedElementNode & {
  type: "tablerow";
  children: SerializedTableCellNode[];
  height?: number;
};

export type SerializedTableCellNode = SerializedElementNode & {
  type: "tablecell";
  children: SerializedLexicalNode[];
  backgroundColor?: string | null;
  colSpan?: number;
  headerState: number;
  rowSpan?: number;
  verticalAlign?: string;
  width?: number;
};

export type SerializedContactFormNode = SerializedLexicalNode & {
  type: "contact-form";
  visibleLinks: string[];
};

export type SerialisedElementNode = SerializedLexicalNode;

export type SerializedExpandNode = SerializedElementNode & {
  type: "expand";
  title: string;
  open: boolean;
};

export type SerializedTabsContainerNode = SerializedElementNode & {
  type: "tabs-container";
  activeTab: string;
};

export type SerializedTabItemNode = SerializedElementNode & {
  type: "tab-item";
  title: string;
  value: string;
};

export type SerializedFolderListNode = SerializedLexicalNode & {
  type: "folder-list";
  folderId?: string;
  schemaId?: string;
  fieldId?: string;
  values: string[];
};

export type SerializedButtonNode = SerializedLexicalNode & {
  type: "button";
  url: string;
  text: string;
  variant?: string;
  target?: string;
};
