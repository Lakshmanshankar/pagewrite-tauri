import type { SerializedLexicalNode } from "lexical";
import type { MdastNode, MdastParagraph } from "../../types/mdast";
import { createBlockNode, createButtonNode, createParagraphNode } from "../helper";
import type { MDASTAttribute, MDASTRootNode } from "../types";
import { createCalloutNode } from "./callout";
import { createCodeBlockNode } from "./code-block";
import { createExpandNode } from "./expand";
import { createHeadingNode } from "./heading";
import { createInlineWalker } from "./inline-node";
import { createListItemNode, createListNode } from "./list";
import { parseHtmlParagraphElement, parseParagraphNode } from "./paragraph";
import { createTableNode } from "./table";
import { parseTabItem, parseTabs } from "./tabs";
import { parseAttributes, parseBlockDecoration } from "./utils";

const walkInlineNode = createInlineWalker();

const isHtmlHeadingNode = (node: MdastNode | undefined) => {
  return node?.type === "mdxJsxTextElement" && /^h[1-6]$/.test(node.name);
};

const isHtmlBlockquoteNode = (
  node: MdastNode | undefined,
): node is Extract<MdastNode, { type: "mdxJsxTextElement" }> => {
  return node?.type === "mdxJsxTextElement" && node.name === "blockquote";
};

const walkBlockChildren = (children: MdastNode[]) => {
  return children.flatMap((child) => walkBlockNode(child));
};

const walkInlineChildren = (children: MdastNode[]) => {
  return children.flatMap((child) => walkInlineNode(child, { format: 0 }));
};

const walkJsxFlowNode = (node: Extract<MdastNode, { type: "mdxJsxFlowElement" }>): SerializedLexicalNode[] => {
  const attributes = parseAttributes(node.attributes as MDASTAttribute[] | undefined);

  switch (node.name) {
    case "Spacer":
      return [createParagraphNode([])];
    case "Paragraph":
      return [parseHtmlParagraphElement({ attributes: node.attributes, children: node.children }, walkInlineNode)];
    case "p":
      return [parseHtmlParagraphElement({ attributes: node.attributes, children: node.children }, walkInlineNode)];
    case "Quote":
    case "blockquote": {
      const decoration = parseBlockDecoration(attributes);
      return [
        createBlockNode("quote", walkBlockChildren(node.children), {
          format: decoration.format ?? "",
          indent: decoration.indent ?? 0,
        }),
      ];
    }
    case "Heading": {
      const decoration = parseBlockDecoration(attributes);
      const tag = attributes.tag || attributes.level || "h1";
      return [createHeadingNode(tag, node.children, walkInlineNode, decoration.format ?? "", decoration.indent ?? 0)];
    }
    case "Callout":
      return [createCalloutNode(node, walkBlockNode)];
    case "Expand":
      return [createExpandNode(node, walkBlockNode)];
    case "Tabs":
      return [parseTabs(node, walkBlockNode)];
    case "TabItem":
      return [parseTabItem(node, walkBlockNode)];
    case "Columns":
      return [
        {
          type: "column-container",
          layout: attributes.template || "1fr 1fr",
          children: walkBlockChildren(node.children),
          direction: null,
          format: "",
          indent: 0,
          version: 1,
        } as unknown as SerializedLexicalNode,
      ];
    case "ColumnItem":
      return [
        {
          type: "column-item",
          children: walkBlockChildren(node.children),
          direction: null,
          format: "",
          indent: 0,
          version: 1,
        } as unknown as SerializedLexicalNode,
      ];
    case "ContactForm":
      return [
        {
          type: "contact-form",
          version: 1,
          visibleLinks: attributes.visibleLinks ? attributes.visibleLinks.split(",") : [],
        } as SerializedLexicalNode,
      ];
    case "FolderList": {
      const parsedValues = attributes.values
        ? attributes.values
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean)
        : [];

      return [
        {
          type: "folder-list",
          version: 1,
          folderId: attributes.folderId || undefined,
          schemaId: attributes.schemaId || undefined,
          fieldId: attributes.fieldId || undefined,
          values: parsedValues,
        } as SerializedLexicalNode,
      ];
    }
    case "Code":
      return [createCodeBlockNode(attributes.lang || "", attributes.value || "")];
    case "HorizontalRule":
    case "Divider":
      return [{ type: "horizontalrule", version: 1 } as SerializedLexicalNode];
    case "Button": {
      const childText = node.children
        .filter((child): child is Extract<MdastNode, { type: "text" }> => child.type === "text")
        .map((child) => child.value)
        .join("");
      const text = childText || (attributes.text as string) || (attributes.label as string) || "Button";
      const url = (attributes.link as string) || (attributes.href as string) || (attributes.url as string) || "";
      const variant = (attributes.variant as string) || "default";
      const target = (attributes.target as string) || "_self";
      return [createParagraphNode([createButtonNode({ text, url, variant, target }) as SerializedLexicalNode])];
    }
    default:
      return [];
  }
};

const walkJsxTextNode = (node: Extract<MdastNode, { type: "mdxJsxTextElement" }>): SerializedLexicalNode[] => {
  if (node.name === "p") {
    return [parseHtmlParagraphElement({ attributes: node.attributes, children: node.children }, walkInlineNode)];
  }

  if (node.name === "Button") {
    return [createParagraphNode(walkInlineNode(node, { format: 0 }))];
  }

  if (/^h[1-6]$/.test(node.name)) {
    const attributes = parseAttributes(node.attributes as MDASTAttribute[] | undefined);
    const decoration = parseBlockDecoration(attributes);
    return [
      createHeadingNode(node.name, node.children, walkInlineNode, decoration.format ?? "", decoration.indent ?? 0),
    ];
  }

  if (node.name === "blockquote") {
    const attributes = parseAttributes(node.attributes as MDASTAttribute[] | undefined);
    const decoration = parseBlockDecoration(attributes);
    return [
      createBlockNode("quote", walkInlineChildren(node.children), {
        format: decoration.format ?? "",
        indent: decoration.indent ?? 0,
      }),
    ];
  }

  return [];
};

const walkBlockNode = (node: MdastNode): SerializedLexicalNode[] => {
  switch (node.type) {
    case "paragraph": {
      const firstChild = node.children[0] as MdastNode | undefined;

      if (node.children.length === 1 && isHtmlHeadingNode(firstChild)) {
        const htmlHeadingNode = firstChild as MdastNode & {
          name: string;
          attributes?: unknown[];
          children: MdastNode[];
        };
        const attributes = parseAttributes(htmlHeadingNode.attributes as MDASTAttribute[] | undefined);
        const decoration = parseBlockDecoration(attributes, {
          format: node.format,
          indent: node.indent,
        });

        return [
          createHeadingNode(
            htmlHeadingNode.name,
            htmlHeadingNode.children,
            walkInlineNode,
            decoration.format ?? "",
            decoration.indent ?? 0,
          ),
        ];
      }

      if (node.children.length === 1 && isHtmlBlockquoteNode(firstChild)) {
        const htmlBlockquoteNode = firstChild as MdastNode & {
          attributes?: unknown[];
          children: MdastNode[];
        };
        const attributes = parseAttributes(htmlBlockquoteNode.attributes as MDASTAttribute[] | undefined);
        const decoration = parseBlockDecoration(attributes, {
          format: node.format,
          indent: node.indent,
        });

        return [
          createBlockNode("quote", walkInlineChildren(htmlBlockquoteNode.children), {
            format: decoration.format ?? "",
            indent: decoration.indent ?? 0,
          }),
        ];
      }

      if (node.children.length === 1 && firstChild?.type === "mdxJsxTextElement" && firstChild.name === "Callout") {
        return [createCalloutNode(firstChild, walkBlockNode)];
      }

      return [parseParagraphNode(node as MdastParagraph, walkInlineNode)];
    }
    case "heading":
      return [createHeadingNode(`h${node.depth}`, node.children, walkInlineNode, node.format ?? "", node.indent ?? 0)];
    case "blockquote":
      return [createBlockNode("quote", walkBlockChildren(node.children))];
    case "list":
      return [createListNode(node, walkBlockChildren, walkInlineChildren)];
    case "listItem":
      return [createListItemNode(node, walkBlockChildren, walkInlineChildren)];
    case "table":
      return [createTableNode(node, walkInlineNode)];
    case "mdxFlowExpression":
      return [];
    case "code":
      return [createCodeBlockNode(node.lang || "", node.value || "")];
    case "thematicBreak":
      return [{ type: "horizontalrule", version: 1 } as SerializedLexicalNode];
    case "mdxJsxTextElement":
      return walkJsxTextNode(node);
    case "mdxJsxFlowElement":
      return walkJsxFlowNode(node);
    default:
      return [];
  }
};

export const attachTableWidths = (node: MdastNode) => {
  if (!("children" in node) || !Array.isArray(node.children)) return;
  const children = node.children as MdastNode[];
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (!child) continue;
    if (child.type === "table") {
      const prev = children[i - 1];
      if (prev?.type === "mdxFlowExpression" && typeof prev.value === "string") {
        const m = prev.value.match(/col-widths:\s*([\d.,\s]+)/);
        const capture = m?.[1];
        if (capture) {
          child.colWidths = capture
            .split(",")
            .map((s: string) => Math.round(Number(s.trim())))
            .filter((n: number) => !Number.isNaN(n));
        }
      }
    } else {
      attachTableWidths(child);
    }
  }
};

export const convertMdastToLexical = (root: MDASTRootNode) => {
  attachTableWidths(root as unknown as MdastNode);
  return {
    root: {
      children: (root.children as MdastNode[]).flatMap((node) => walkBlockNode(node)),
      direction: null,
      format: "",
      indent: 0,
      type: "root",
      version: 1,
    },
  };
};
