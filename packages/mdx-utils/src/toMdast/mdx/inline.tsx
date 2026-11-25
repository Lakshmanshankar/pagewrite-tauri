import type { MdastNode } from "../../types/mdast";
import {
  escapeAttribute,
  escapeHtml,
  escapeMarkdownText,
  normalizeInlineText,
  serializeAttributes,
  wrapMarkdownDelimited,
} from "./shared";

export const renderInlineHtml = (node: MdastNode): string => {
  switch (node.type) {
    case "text": {
      return escapeHtml(normalizeInlineText(node.value));
    }
    case "break":
      return "<br />";
    case "strong":
      return wrapMarkdownDelimited(node.children.map(renderInlineHtml).join(""), "**");
    case "emphasis":
      return wrapMarkdownDelimited(node.children.map(renderInlineHtml).join(""), "*");
    case "delete":
      return `<del>${node.children.map(renderInlineHtml).join("")}</del>`;
    case "inlineCode":
      return wrapMarkdownDelimited(node.value.replace(/`/g, "\\`"), "`");
    case "inlineMath":
      return `$${node.value}$`;
    case "link": {
      const href = escapeAttribute(node.url);
      const title = node.title ? ` title="${escapeAttribute(node.title)}"` : "";
      return `<a href="${href}"${title}>${node.children.map(renderInlineHtml).join("")}</a>`;
    }
    case "image": {
      const src = escapeAttribute(node.url);
      const alt = node.alt ? escapeAttribute(node.alt) : "";
      const title = node.title ? ` title="${escapeAttribute(node.title)}"` : "";
      return `<img src="${src}" alt="${alt}"${title} />`;
    }
    case "mdxJsxTextElement": {
      const children = node.children.map(renderInlineHtml).join("");
      return `<${node.name}${serializeAttributes(node.attributes)}>${children}</${node.name}>`;
    }
    case "mdxJsxFlowElement": {
      return `<${node.name}${serializeAttributes(node.attributes)}></${node.name}>`;
    }
    default:
      return "";
  }
};

export const renderInlineMarkdown = (node: MdastNode): string => {
  switch (node.type) {
    case "text": {
      return escapeMarkdownText(normalizeInlineText(node.value));
    }
    case "break":
      return "\\\n";
    case "strong":
      return wrapMarkdownDelimited(node.children.map(renderInlineMarkdown).join(""), "**");
    case "emphasis":
      return wrapMarkdownDelimited(node.children.map(renderInlineMarkdown).join(""), "*");
    case "delete":
      return `~~${node.children.map(renderInlineMarkdown).join("")}~~`;
    case "inlineCode":
      return wrapMarkdownDelimited(node.value.replace(/`/g, "\\`"), "`");
    case "inlineMath":
      return `$${node.value}$`;
    case "link": {
      const text = node.children.map(renderInlineMarkdown).join("");
      const href = node.url.replace(/ /g, "%20");
      const title = node.title ? ` "${node.title.replace(/"/g, '\\"')}"` : "";
      return `[${text}](${href}${title})`;
    }
    case "image": {
      const alt = node.alt ?? "";
      const src = node.url.replace(/ /g, "%20");
      const title = node.title ? ` "${node.title.replace(/"/g, '\\"')}"` : "";
      return `![${alt}](${src}${title})`;
    }
    case "mdxJsxTextElement": {
      const children = node.children.map(renderInlineHtml).join("");
      return `<${node.name}${serializeAttributes(node.attributes)}>${children}</${node.name}>`;
    }
    case "mdxJsxFlowElement": {
      return `<${node.name}${serializeAttributes(node.attributes)}></${node.name}>`;
    }
    default:
      return "";
  }
};

export const renderInlineChildrenHtml = (children: MdastNode[] = []): string => {
  return children.map(renderInlineHtml).join("");
};

export const renderInlineChildrenMarkdown = (children: MdastNode[] = []): string => {
  return children.map(renderInlineMarkdown).join("");
};

export const nodeNeedsHtmlInline = (node: MdastNode): boolean => {
  switch (node.type) {
    case "image":
      return true;
    case "mdxJsxTextElement":
    case "mdxJsxFlowElement":
      return true;
    case "strong":
    case "emphasis":
    case "delete":
      return node.children.some(nodeNeedsHtmlInline);
    case "link":
      return node.children.some(nodeNeedsHtmlInline);
    default:
      return false;
  }
};
