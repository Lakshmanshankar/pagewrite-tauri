import type { MDASTAttribute } from "../types";

export type BlockDecoration = {
  format?: string;
  indent?: number;
};

const unescapeAttributeValue = (value: string): string => {
  return value
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
};

const getExpressionLiteralValue = (value: unknown): string | null => {
  if (!value || typeof value !== "object") return null;

  const expressionValue = (value as { value?: unknown }).value;
  if (typeof expressionValue !== "string") return null;

  const estree = (
    value as { data?: { estree?: { body?: Array<{ expression?: { type?: string; value?: unknown } }> } } }
  ).data?.estree;
  const literal = estree?.body?.[0]?.expression;

  if (literal?.type === "Literal") {
    return String(literal.value ?? "");
  }

  if (literal?.type === "TemplateLiteral") {
    return (literal as any).quasis?.map((q: any) => q.value?.cooked || "").join("") ?? "";
  }

  return expressionValue;
};

export const parseAttributes = (attributes: MDASTAttribute[] = []) => {
  const parsed: Record<string, string> = {};

  for (const attribute of attributes) {
    if (attribute.type !== "mdxJsxAttribute") continue;

    if (typeof attribute.value === "string") {
      parsed[attribute.name] = unescapeAttributeValue(attribute.value);
      continue;
    }

    if (attribute.value == null) {
      parsed[attribute.name] = "";
      continue;
    }

    parsed[attribute.name] = getExpressionLiteralValue(attribute.value) ?? "";
  }

  return parsed;
};

export const parseBlockDecoration = (
  attributes: Record<string, string>,
  fallback: BlockDecoration = {},
): BlockDecoration => {
  const decoration: BlockDecoration = {
    format: fallback.format,
    indent: fallback.indent,
  };

  if (attributes.format) {
    decoration.format = attributes.format;
  }

  if (attributes.indent) {
    const indent = Number(attributes.indent);
    decoration.indent = Number.isNaN(indent) ? fallback.indent : indent;
  }

  const className = attributes.class ?? attributes.className ?? "";

  const formatMatch = className.match(/(?:^|\s)text-([^\s]+)/);
  if (formatMatch) {
    decoration.format = formatMatch[1];
  }

  const indentMatch = className.match(/(?:^|\s)indent-(\d+)/);
  if (indentMatch) {
    decoration.indent = Number(indentMatch[1]);
  }

  return decoration;
};
