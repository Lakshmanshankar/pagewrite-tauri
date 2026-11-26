import type { SerializedElementNode, SerializedLexicalNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type { SerializedListNode } from "../../types/serialized-lexical";

export interface ConversionContext {
  listType?: SerializedListNode["listType"];
}

export type NodeParser = (node: SerializedElementNode, context?: ConversionContext) => MdastNode | null;
export type TextNodeParser = (node: SerializedLexicalNode) => MdastNode;
export type ChildNodeParser = (node: SerializedElementNode) => MdastNode[];
