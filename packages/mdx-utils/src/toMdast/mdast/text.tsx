import { IS_BOLD, IS_CODE, IS_HIGHLIGHT, IS_ITALIC, IS_STRIKETHROUGH, IS_UNDERLINE } from "lexical";
import type { MastNodeTextNodeType, MdastNode } from "../../types/mdast";

const FORMAT_ORDER: {
  flag: number;
  wrap: MastNodeTextNodeType;
}[] = [
  { flag: IS_BOLD, wrap: "strong" },
  { flag: IS_ITALIC, wrap: "emphasis" },
  { flag: IS_STRIKETHROUGH, wrap: "delete" },
  { flag: IS_UNDERLINE, wrap: "mdxJsxTextElement" },
  { flag: IS_HIGHLIGHT, wrap: "mdxJsxTextElement" },
];

export function lexicalTextToMdast(text: string, format: number): MdastNode {
  if ((format & IS_CODE) !== 0) {
    return {
      type: "inlineCode",
      value: text,
    };
  }

  let node: MdastNode = {
    type: "text",
    value: text,
  };

  for (const { flag, wrap } of FORMAT_ORDER) {
    if ((format & flag) !== 0) {
      const nodeProps = {
        type: wrap,
        children: [node],
      } as MdastNode;

      if (nodeProps.type === "mdxJsxTextElement") {
        nodeProps.name = flag === IS_HIGHLIGHT ? "mark" : "u";
        nodeProps.attributes = [];
      }
      node = nodeProps;
    }
  }

  return node;
}
