import type { SerializedEditorState, SerializedElementNode, SerializedParagraphNode } from "lexical";
import type { Root } from "mdast";
import type { MdastNode } from "../types/mdast";
import type {
  SerializedCalloutNode,
  SerializedCodeBlockNode,
  SerializedContactFormNode,
  SerializedFolderListNode,
  SerializedHeadingNode,
  SerializedImageNode,
  SerializedListNode,
  SerializedTableNode,
} from "../types/serialized-lexical";
import {
  convertToBlockQuoteNode,
  convertToCalloutNode,
  convertToCodeNode,
  convertToColumnNode,
  convertToContactFormNode,
  convertToExpandNode,
  convertToFolderListNode,
  convertToHeadingNode,
  convertToImageNode,
  convertToListNode,
  convertToPargraphNode,
  convertToTableNode,
  convertToThematicBreakNode,
  createMdastTabItem,
  createMdastTabs,
  elementNodeParser,
  processNodeChildren,
} from "./mdast";
import { convertToMDX_internal } from "./mdx";

export const convertToMDAST = (editorRootJson: SerializedEditorState) => {
  const rootChildren = editorRootJson.root.children;
  const mdastRoot: { type: "root"; children: MdastNode[] } = {
    type: "root",
    children: [],
  };
  const mdast: MdastNode[] = [];
  for (const node of rootChildren) {
    if (node.type === "paragraph")
      mdast.push(convertToPargraphNode(node as SerializedParagraphNode, processNodeChildren));
    if (node.type === "heading") mdast.push(convertToHeadingNode(node as SerializedHeadingNode, processNodeChildren));
    if (node.type === "code-block" || node.type === "code")
      mdast.push(convertToCodeNode(node as SerializedCodeBlockNode));
    if (node.type === "list") mdast.push(convertToListNode(node as SerializedListNode, elementNodeParser));
    if (node.type === "quote") mdast.push(convertToBlockQuoteNode(node as SerializedElementNode, processNodeChildren));
    if (node.type === "horizontalrule") mdast.push(convertToThematicBreakNode());
    if (node.type === "image")
      mdast.push({
        type: "paragraph",
        children: [convertToImageNode(node as SerializedImageNode, true)],
      });
    if (node.type === "callout-container")
      mdast.push(convertToCalloutNode(node as SerializedCalloutNode, elementNodeParser));
    if (node.type === "column-container")
      mdast.push(convertToColumnNode(node as SerializedElementNode & { layout: string }, elementNodeParser));
    if (node.type === "table") mdast.push(convertToTableNode(node as SerializedTableNode));
    if (node.type === "contact-form") mdast.push(convertToContactFormNode(node as SerializedContactFormNode));
    if (node.type === "expand") mdast.push(convertToExpandNode(node as any, elementNodeParser));
    if (node.type === "tabs-container") mdast.push(createMdastTabs(node as any, elementNodeParser));
    if (node.type === "tab-item") mdast.push(createMdastTabItem(node as any, elementNodeParser));
    if (node.type === "folder-list") mdast.push(convertToFolderListNode(node as SerializedFolderListNode));
  }
  mdastRoot.children = mdast;
  return mdastRoot;
};

export const convertToMDX = (editorRootJson: SerializedEditorState) => {
  const mdast = convertToMDAST(editorRootJson as SerializedEditorState);
  const mdx = convertToMDX_internal(mdast as unknown as Root);
  return mdx;
};

export const init = async () => {
  return undefined;
};
