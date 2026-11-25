import type { SerializedLexicalNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type { SerializedCodeBlockNode } from "../../types/serialized-lexical";

export const convertToCodeNode = (node: SerializedCodeBlockNode): MdastNode => {
  const codeValue = node.children
    .map((childNode: SerializedLexicalNode) => {
      if (childNode.type === "linebreak") {
        return "\n";
      }
      if ("text" in childNode && typeof childNode.text === "string") {
        return childNode.text;
      }
      return "";
    })
    .join("");

  return {
    type: "code",
    lang: node.language || node.lang || null,
    value: codeValue,
    format: typeof node.format === "string" ? node.format : undefined,
  };
};
