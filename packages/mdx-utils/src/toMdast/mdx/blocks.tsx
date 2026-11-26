import type { MdastNode } from "../../types/mdast";
import {
  nodeNeedsHtmlInline,
  renderInlineChildrenHtml,
  renderInlineChildrenMarkdown,
  renderInlineHtml,
} from "./inline";
import {
  buildDecorationAttributes,
  hasDefaultBlockDecoration,
  indentLines,
  isBlockNode,
  serializeAttributes,
} from "./shared";

const blockNeedsHtml = (format: string | undefined, indent: number | undefined, children: MdastNode[]): boolean => {
  if (children.length === 0) return true;
  if (!hasDefaultBlockDecoration(format, indent)) return true;
  return children.some(nodeNeedsHtmlInline);
};

export const renderParagraph = (node: Extract<MdastNode, { type: "paragraph" }>): string => {
  if (node.children.length === 0) {
    return "<Spacer />";
  }

  if (blockNeedsHtml(node.format, node.indent, node.children)) {
    return `<p${buildDecorationAttributes(node.format, node.indent)}>${renderInlineChildrenHtml(node.children)}</p>`;
  }

  return renderInlineChildrenMarkdown(node.children);
};

const escapeTableCell = (value: string): string => {
  return value.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
};

const renderTableCell = (node: Extract<MdastNode, { type: "tableCell" }>): string => {
  return escapeTableCell(renderInlineChildrenMarkdown(node.children));
};

export const renderTable = (node: Extract<MdastNode, { type: "table" }>): string => {
  const rows = node.children.filter(
    (child): child is Extract<MdastNode, { type: "tableRow" }> => child.type === "tableRow",
  );
  if (rows.length === 0) return "";

  const columnCount = Math.max(...rows.map((row) => row.children.length), 1);
  const normalizeRow = (row: Extract<MdastNode, { type: "tableRow" }>) => {
    const cells = row.children.map(renderTableCell);
    while (cells.length < columnCount) cells.push("");
    return cells.slice(0, columnCount);
  };

  const headerRow = rows[0];
  if (!headerRow) return "";
  const header = normalizeRow(headerRow);
  const separator = Array.from({ length: columnCount }, () => "---");
  const body = rows.slice(1).map(normalizeRow);

  const tableMd = [header, separator, ...body].map((cells) => `| ${cells.join(" | ")} |`).join("\n");

  const widths = "colWidths" in node && Array.isArray(node.colWidths) ? node.colWidths : undefined;
  if (widths && widths.length > 0) {
    return `<!-- col-widths: ${widths.join(",")} -->\n\n${tableMd}`;
  }

  return tableMd;
};

const hasInlineLineBreak = (children: MdastNode[]): boolean => {
  return children.some((child) => child.type === "break");
};

export const renderHeading = (node: Extract<MdastNode, { type: "heading" }>): string => {
  const depth = Math.min(Math.max(node.depth, 1), 6);
  if (blockNeedsHtml(node.format, node.indent, node.children) || hasInlineLineBreak(node.children)) {
    return `<h${depth}${buildDecorationAttributes(node.format, node.indent)}>${renderInlineChildrenHtml(node.children)}</h${depth}>`;
  }

  return `${"#".repeat(depth)} ${renderInlineChildrenMarkdown(node.children)}`;
};

const renderListItem = (
  node: Extract<MdastNode, { type: "listItem" }>,
  ordered: boolean,
  index: number,
  start: number | null,
  depth: number,
): { hasInlineContent: boolean; lines: string[] } => {
  const inlineChildren = node.children.filter((child) => !isBlockNode(child));
  const blockChildren = node.children.filter(isBlockNode);
  const marker =
    node.checked !== null
      ? `- [${node.checked ? "x" : " "}]`
      : ordered
        ? `${node.value ?? (start ?? 1) + index}.`
        : "-";
  const baseIndent = "   ".repeat(depth);
  const continuationIndent = `${baseIndent}${" ".repeat(marker.length + 1)}`;
  const inlineContent = renderInlineChildrenMarkdown(inlineChildren).trim();
  const nestedBlocks = blockChildren
    .map((child) => {
      if (child.type === "list") return renderList(child, depth + 1);
      if (child.type === "paragraph") {
        return indentLines(renderInlineChildrenMarkdown(child.children), continuationIndent);
      }
      return indentLines(renderBlock(child), continuationIndent);
    })
    .filter((value) => value.length > 0);

  if (inlineContent.length === 0) {
    return {
      hasInlineContent: false,
      lines: nestedBlocks.flatMap((block) => block.split("\n")),
    };
  }

  return {
    hasInlineContent: true,
    lines: [`${baseIndent}${marker} ${inlineContent}`, ...nestedBlocks.flatMap((block) => block.split("\n"))],
  };
};

export const renderList = (node: Extract<MdastNode, { type: "list" }>, depth = 0): string => {
  const listItems = node.children.filter(
    (child): child is Extract<MdastNode, { type: "listItem" }> => child.type === "listItem",
  );
  const lines: string[] = [];

  for (const [index, child] of listItems.entries()) {
    const renderedItem = renderListItem(child, node.ordered, index, node.start, depth);

    if (!renderedItem.hasInlineContent && lines.length > 0) {
      lines.push(...renderedItem.lines);
      continue;
    }

    lines.push(...renderedItem.lines);
  }

  return lines.join("\n");
};

export const renderCode = (node: Extract<MdastNode, { type: "code" }>): string => {
  // Find the longest sequence of backticks in the code block
  const match = node.value.match(/`{3,}/g);
  const backtickCount = match ? Math.max(...match.map((m) => m.length)) + 1 : 3;
  const delimiter = "`".repeat(backtickCount);

  return `${delimiter}${node.lang || ""}\n${node.value}\n${delimiter}`;
};

export const renderFlowElement = (node: Extract<MdastNode, { type: "mdxJsxFlowElement" }>): string => {
  const hasBlockChildren = node.children.some(isBlockNode);
  const separator = hasBlockChildren ? "\n\n" : "";
  const children = node.children.map(renderBlock).join(separator);
  const content = hasBlockChildren ? `\n${children}\n` : children;

  return `<${node.name}${serializeAttributes(node.attributes)}>${content}</${node.name}>`;
};

export function renderBlock(node: MdastNode): string {
  switch (node.type) {
    case "paragraph":
      return renderParagraph(node);
    case "heading":
      return renderHeading(node);
    case "listItem":
      return renderListItem(node, false, 0, null, 0).lines.join("\n");
    case "list":
      return renderList(node);
    case "blockquote":
      return `<blockquote>${node.children.map(renderBlock).join("")}</blockquote>`;
    case "code":
      return renderCode(node);
    case "thematicBreak":
      return "---";
    case "table":
      return renderTable(node);
    case "mdxJsxFlowElement":
      return renderFlowElement(node);
    default:
      return renderInlineHtml(node);
  }
}
