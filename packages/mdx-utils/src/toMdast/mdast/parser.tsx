import type { SerializedElementNode, SerializedLexicalNode, SerializedParagraphNode } from "lexical";
import type { MdastNode } from "../../types/mdast";
import type {
  SerializedCalloutNode,
  SerializedCodeBlockNode,
  SerializedHeadingNode,
  SerializedListItemNode,
  SerializedListNode,
  SerializedTableNode,
} from "../../types/serialized-lexical";
import { convertToBlockQuoteNode } from "./blockquote";
import { convertToButtonNode } from "./button";
import { convertToCalloutNode } from "./callout";
import { convertToCodeNode } from "./code";
import { convertToColumnNode } from "./column";
import { convertToContactFormNode } from "./contact-form";
import { convertToExpandNode } from "./expand";
import { convertToHeadingNode } from "./heading";
import { convertToImageNode } from "./image";
import { convertLinkNode } from "./link";
import { convertToListNode, convertTolistItemNode } from "./list";
import { convertToPargraphNode } from "./paragraph";
import { convertToTableNode } from "./table";
import { createMdastTabItem, createMdastTabs } from "./tabs";
import { lexicalTextToMdast } from "./text";
import { convertToThematicBreakNode } from "./thematic-break";
import type { ChildNodeParser, ConversionContext, NodeParser, TextNodeParser } from "./types";
import { isSerializedImageNode, isSerializedLineBreakNode, isSerializedLinkNode, isSerializedTextNode } from "./utils";

export const processTextNode: TextNodeParser = (node: SerializedLexicalNode): MdastNode => {
  if (isSerializedLinkNode(node)) {
    return convertLinkNode(node, processTextNode);
  }
  if (isSerializedTextNode(node)) {
    return lexicalTextToMdast(node.text, node.format);
  }
  if (isSerializedLineBreakNode(node)) {
    return { type: "break" };
  }
  if (isSerializedImageNode(node)) {
    return convertToImageNode(node, true);
  }
  if ((node as any).type === "contact-form") {
    return convertToContactFormNode(node as any);
  }
  if ((node as any).type === "inline-math") {
    return { type: "inlineMath", value: (node as any).equation };
  }
  if ((node as any).type === "button") {
    return convertToButtonNode(node as any);
  }
  return lexicalTextToMdast("", 0);
};

export const processNodeChildren: ChildNodeParser = (node: SerializedElementNode): MdastNode[] => {
  if (!node.children) return [];
  return node.children.map((childNode) => processTextNode(childNode)).filter((c): c is MdastNode => c !== null);
};

export const elementNodeParser: NodeParser = (
  node: SerializedElementNode,
  context?: ConversionContext,
): MdastNode | null => {
  switch (node.type) {
    case "paragraph":
      return convertToPargraphNode(node as SerializedParagraphNode, processNodeChildren);
    case "heading":
      return convertToHeadingNode(node as SerializedHeadingNode, processNodeChildren);
    case "text":
      return processTextNode(node as SerializedLexicalNode);
    case "callout-container":
      return convertToCalloutNode(node as SerializedCalloutNode, elementNodeParser);
    case "column-container":
      return convertToColumnNode(node as any, elementNodeParser);
    case "horizontalrule":
      return convertToThematicBreakNode();
    case "image":
      return {
        type: "paragraph",
        children: [convertToImageNode(node as any, true)],
      };
    case "list":
      return convertToListNode(node as SerializedListNode, elementNodeParser);
    case "listitem":
      if (context?.listType) {
        return convertTolistItemNode(
          node as SerializedListItemNode,
          context.listType,
          elementNodeParser,
          processTextNode,
        );
      }
      return null;
    case "code-block":
    case "code":
      return convertToCodeNode(node as SerializedCodeBlockNode);
    case "quote":
      return convertToBlockQuoteNode(node, processNodeChildren);
    case "table":
      return convertToTableNode(node as SerializedTableNode);
    case "contact-form":
      return convertToContactFormNode(node as any);
    case "button":
      return convertToButtonNode(node as any);
    case "expand":
      return convertToExpandNode(node as any, elementNodeParser);
    case "tabs-container":
      return createMdastTabs(node as any, elementNodeParser);
    case "tab-item":
      return createMdastTabItem(node as any, elementNodeParser);
    default:
      return null;
  }
};
