import type { MdastNode, MdastParagraph } from "../../types/mdast";
import { createParagraphNode } from "../helper";
import type { MDASTAttribute } from "../types";
import { createImageNode } from "./image";
import type { InlineWalker } from "./types";
import type { BlockDecoration } from "./utils";
import { parseAttributes, parseBlockDecoration } from "./utils";

type ParagraphLikeNode = {
  attributes?: unknown[];
  children: MdastNode[];
};

export const isHtmlParagraphNode = (node: MdastNode | undefined) => {
  return node?.type === "mdxJsxTextElement" && node.name === "p";
};

export const parseParagraphChildren = (
  children: MdastNode[],
  inlineWalker: InlineWalker,
  decoration: BlockDecoration = {},
) => {
  return createParagraphNode(
    children.flatMap((child) => {
      if (child.type === "mdxJsxFlowElement" && child.name === "Image") {
        return [createImageNode(parseAttributes(child.attributes as MDASTAttribute[] | undefined))];
      }

      return inlineWalker(child, { format: 0 });
    }),
    {
      format: decoration.format ?? "",
      indent: decoration.indent ?? 0,
    },
  );
};

export const parseParagraphNode = (node: MdastParagraph, inlineWalker: InlineWalker) => {
  const firstChild = node.children[0] as MdastNode | undefined;

  if (node.children.length === 1 && isHtmlParagraphNode(firstChild)) {
    const htmlParagraphNode = firstChild as MdastNode & ParagraphLikeNode;
    return parseParagraphChildren(
      htmlParagraphNode.children,
      inlineWalker,
      parseBlockDecoration(parseAttributes(htmlParagraphNode.attributes as MDASTAttribute[] | undefined), {
        format: node.format,
        indent: node.indent,
      }),
    );
  }

  return parseParagraphChildren(node.children as MdastNode[], inlineWalker, {
    format: node.format,
    indent: node.indent,
  });
};

export const parseHtmlParagraphElement = (node: ParagraphLikeNode, inlineWalker: InlineWalker) => {
  return parseParagraphChildren(
    node.children,
    inlineWalker,
    parseBlockDecoration(parseAttributes(node.attributes as MDASTAttribute[] | undefined)),
  );
};
