import type { SerializedLexicalNode } from "lexical";

// Helper for creating base block nodes (paragraph, quote, etc.)
export const createBlockNode = (
  nodeType: "paragraph" | "quote",
  children: SerializedLexicalNode[] = [],
  overrides = {},
) => {
  const baseNode = {
    direction: null,
    type: nodeType,
    version: 1,
    format: "",
    indent: 0,
    children,
    ...overrides,
  };

  // Add paragraph-specific fields only for paragraph nodes
  if (nodeType === "paragraph") {
    return {
      ...baseNode,
      textFormat: 0,
      textStyle: "",
    };
  }

  return baseNode;
};

// Backward compatibility: keep createParagraphNode as an alias
export const createParagraphNode = (children: SerializedLexicalNode[] = [], overrides = {}) =>
  createBlockNode("paragraph", children, overrides);

export const createTextNode = (text: string, format = 0, attributes = {}) => ({
  detail: 0,
  format: Number(format),
  mode: "normal",
  style: "",
  text,
  type: "text",
  version: 1,
  ...attributes,
});

export const createCodeHighlightNode = (text: string, attributes = {}) => ({
  detail: 0,
  format: 0,
  mode: "normal",
  style: "",
  text,
  type: "code-highlight",
  version: 1,
  ...attributes,
});

export const createCodeNode = (children: SerializedLexicalNode[], language = "", attributes = {}) => ({
  children,
  direction: null,
  format: "start",
  indent: 0,
  language,
  theme: "github-dark",
  type: "code",
  version: 1,
  ...attributes,
});

export const createLinkNode = (children: SerializedLexicalNode[], url: string, attributes = {}) => ({
  children,
  direction: null,
  format: "",
  indent: 0,
  type: "link",
  version: 1,
  rel: "noreferrer",
  target: null,
  title: null,
  url,
  ...attributes,
});

export const createLineBreakNode = () => ({
  type: "linebreak",
  version: 1,
});

export const createButtonNode = (payload: { url?: string; text?: string; variant?: string; target?: string }) => ({
  type: "button",
  version: 1,
  url: payload.url ?? "",
  text: payload.text ?? "Button",
  variant: payload.variant ?? "default",
  target: payload.target ?? "_self",
});
