import type { MdastNode, MdxJsxAttribute } from "../../types/mdast";

export const escapeHtml = (value: string): string => {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
};

export const escapeAttribute = (value: string): string => {
  return escapeHtml(value).replace(/"/g, "&quot;");
};

export const normalizeInlineText = (value: string): string => {
  return value.replace(/[ \t\r\n]+/g, " ");
};

export const escapeMarkdownText = (value: string): string => {
  return value.replace(/\\/g, "\\\\").replace(/([`*_[\]])/g, "\\$1");
};

export const serializeAttributes = (attributes: MdxJsxAttribute[] = []): string => {
  const renderedAttributes = attributes
    .filter((attribute) => attribute.value != null)
    .map((attribute) => `${attribute.name}="${escapeAttribute(String(attribute.value))}"`);

  return renderedAttributes.length > 0 ? ` ${renderedAttributes.join(" ")}` : "";
};

export const wrapMarkdownDelimited = (value: string, delimiter: string): string => {
  const leadingWhitespace = value.match(/^\s*/)?.[0] ?? "";
  const trailingWhitespace = value.match(/\s*$/)?.[0] ?? "";
  const innerValue = value.slice(leadingWhitespace.length, value.length - trailingWhitespace.length);

  if (innerValue.length === 0) return value;
  return `${leadingWhitespace}${delimiter}${innerValue}${delimiter}${trailingWhitespace}`;
};

export const hasDefaultBlockDecoration = (format?: string, indent?: number): boolean => {
  return (!format || format === "" || format === "start") && (!indent || indent === 0);
};

export const buildDecorationAttributes = (format?: string, indent?: number): string => {
  const attributes: string[] = [];

  if (!hasDefaultBlockDecoration(format, indent) && format) {
    attributes.push(`class="text-${escapeAttribute(format)} indent-${indent}"`);
  }

  return attributes.length > 0 ? ` ${attributes.join(" ")}` : "";
};

export const isBlockNode = (node: MdastNode): boolean => {
  return [
    "paragraph",
    "heading",
    "blockquote",
    "list",
    "listItem",
    "code",
    "thematicBreak",
    "mdxJsxFlowElement",
  ].includes(node.type);
};

export const indentLines = (value: string, prefix: string): string => {
  return value
    .split("\n")
    .map((line) => (line.length > 0 ? `${prefix}${line}` : line))
    .join("\n");
};
