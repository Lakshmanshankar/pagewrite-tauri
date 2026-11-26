import type { SerializedLexicalNode } from "lexical";
import type { MdastNode } from "../../types/mdast";

export type InlineContext = {
  format: number;
};

export type InlineWalker = (node: MdastNode, context: InlineContext) => SerializedLexicalNode[];
