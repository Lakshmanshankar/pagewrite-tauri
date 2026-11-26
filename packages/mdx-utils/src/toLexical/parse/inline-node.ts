import type { SerializedLexicalNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import { createButtonNode, createLineBreakNode, createLinkNode, createTextNode } from "../helper";
import type { MDASTAttribute } from "../types";
import { createImageNode } from "./image";
import { parseHtmlParagraphElement } from "./paragraph";
import type { InlineContext, InlineWalker } from "./types";
import { parseAttributes } from "./utils";

const TEXT_FORMAT = {
  bold: 1,
  italic: 2,
  strikethrough: 4,
  underline: 8,
  code: 16,
  highlight: 128,
} as const;

type InlineJsxLikeNode = {
  type: "mdxJsxTextElement";
  name: string;
  attributes?: unknown[];
  children: MdastNode[];
};

export const createInlineWalker = (): InlineWalker => {
  const walkInlineChildren = (children: MdastNode[], context: InlineContext): SerializedLexicalNode[] => {
    return children.flatMap((child) => walkInlineNode(child, context));
  };

  const walkInlineJsxNode = (node: InlineJsxLikeNode, context: InlineContext): SerializedLexicalNode[] => {
    switch (node.name) {
      case "Image":
        return [createImageNode(parseAttributes(node.attributes as MDASTAttribute[] | undefined))];
      case "ContactForm": {
        const attributes = parseAttributes(node.attributes as MDASTAttribute[] | undefined);
        return [
          {
            type: "contact-form",
            version: 1,
            visibleLinks: attributes.visibleLinks ? (attributes.visibleLinks as string).split(",") : [],
          } as SerializedLexicalNode,
        ];
      }
      case "Button": {
        const attributes = parseAttributes(node.attributes as MDASTAttribute[] | undefined);
        const childText = node.children
          .filter((child): child is Extract<MdastNode, { type: "text" }> => child.type === "text")
          .map((child) => child.value)
          .join("");
        const text = childText || (attributes.text as string) || (attributes.label as string) || "Button";
        const url = (attributes.link as string) || (attributes.href as string) || (attributes.url as string) || "";
        const variant = (attributes.variant as string) || "default";
        const target = (attributes.target as string) || "_self";

        return [
          createButtonNode({
            text,
            url,
            variant,
            target,
          }) as SerializedLexicalNode,
        ];
      }
      case "u":
        return walkInlineChildren(node.children, { format: context.format | TEXT_FORMAT.underline });
      case "mark":
        return walkInlineChildren(node.children, { format: context.format | TEXT_FORMAT.highlight });
      case "del":
        return walkInlineChildren(node.children, { format: context.format | TEXT_FORMAT.strikethrough });
      case "strong":
      case "b":
        return walkInlineChildren(node.children, { format: context.format | TEXT_FORMAT.bold });
      case "em":
      case "i":
        return walkInlineChildren(node.children, { format: context.format | TEXT_FORMAT.italic });
      case "code":
        return walkInlineChildren(node.children, { format: context.format | TEXT_FORMAT.code });
      case "br":
        return [createLineBreakNode()];
      case "p":
        return parseHtmlParagraphElement(node, walkInlineNode).children;
      default:
        return walkInlineChildren(node.children, context);
    }
  };

  const walkInlineNode: InlineWalker = (node, context) => {
    if (node.type === "text") {
      return [createTextNode(node.value, context.format)];
    }

    if (node.type === "inlineCode") {
      return [createTextNode(node.value, context.format | TEXT_FORMAT.code)];
    }

    if (node.type === "inlineMath") {
      return [
        {
          type: "inline-math",
          equation: node.value,
          version: 1,
        } as unknown as SerializedLexicalNode,
      ];
    }

    if (node.type === "break") {
      return [createLineBreakNode()];
    }

    if (node.type === "strong") {
      return walkInlineChildren(node.children, { format: context.format | TEXT_FORMAT.bold });
    }

    if (node.type === "emphasis") {
      return walkInlineChildren(node.children, { format: context.format | TEXT_FORMAT.italic });
    }

    if (node.type === "delete") {
      return walkInlineChildren(node.children, { format: context.format | TEXT_FORMAT.strikethrough });
    }

    if (node.type === "link") {
      return [
        createLinkNode(walkInlineChildren(node.children, context), node.url, {
          title: node.title ?? null,
        }),
      ];
    }

    if (node.type === "image") {
      return [
        createImageNode({
          alt: node.alt ?? "",
          caption: node.title ?? "",
          src: node.url ?? "",
        }),
      ];
    }

    if (node.type === "mdxJsxTextElement" || node.type === "mdxJsxFlowElement") {
      return walkInlineJsxNode(node as InlineJsxLikeNode, context);
    }

    return [];
  };

  return walkInlineNode;
};
