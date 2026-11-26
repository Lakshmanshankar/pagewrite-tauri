import type { SerializedLexicalNode, SerializedTextNode } from "lexical";
import type { SerializedImageNode, SerializedLinkNode } from "../../types/serialized-lexical";

export function isSerializedTextNode(node: SerializedLexicalNode): node is SerializedTextNode {
  return node.type === "text";
}

export function isSerializedLinkNode(node: SerializedLexicalNode): node is SerializedLinkNode {
  return node.type === "link";
}

export function isSerializedImageNode(node: SerializedLexicalNode): node is SerializedImageNode {
  return node.type === "image";
}

export function isSerializedLineBreakNode(node: SerializedLexicalNode): node is SerializedLexicalNode {
  return node.type === "linebreak";
}
