import { z } from "zod";

export type MdxJsxAttribute = {
  type: "mdxJsxAttribute";
  name: string;
  value: string | number | boolean | null;
};

export type MdastNode =
  | { type: "text"; value: string }
  | { type: "break" }
  | { type: "strong"; children: MdastNode[] }
  | { type: "emphasis"; children: MdastNode[] }
  | { type: "delete"; children: MdastNode[] }
  | { type: "inlineCode"; value: string }
  | { type: "inlineMath"; value: string }
  | { type: "link"; url: string; title: string | null; children: MdastNode[] }
  | { type: "image"; url: string; alt: string | null; title: string | null }
  | { type: "mdxJsxTextElement"; name: string; attributes: MdxJsxAttribute[]; children: MdastNode[] }
  | { type: "mdxJsxFlowElement"; name: string; attributes: MdxJsxAttribute[]; children: MdastNode[] }
  | { type: "mdxFlowExpression"; value: string }
  | { type: "paragraph"; children: MdastNode[]; format?: string; indent?: number }
  | { type: "thematicBreak" }
  | { type: "heading"; depth: number; children: MdastNode[]; format?: string; indent?: number }
  | { type: "blockquote"; children: MdastNode[] }
  | { type: "code"; lang: string | null; value: string; format?: string }
  | MDASTTableNode
  | MDASTTableRowNode
  | MDASTTableCellNode
  | MDASTListNode
  | MDASTListItemNode;

export type MDASTTableCellNode = {
  type: "tableCell";
  children: MdastNode[];
};

export type MDASTTableRowNode = {
  type: "tableRow";
  children: MDASTTableCellNode[];
};

export type MDASTTableNode = {
  type: "table";
  align?: Array<"left" | "right" | "center" | null>;
  children: MDASTTableRowNode[];
  colWidths?: number[];
};

export type MDASTListItemNode = {
  type: "listItem";
  spread: boolean;
  checked: null | boolean;
  value?: number;
  children: MdastNode[];
  format?: string;
  indent?: number;
};

export type MDASTListNode = {
  type: "list";
  ordered: boolean;
  spread: boolean;
  start: number | null;
  children: MdastNode[];
};

export type CalloutVariant = "info" | "warning" | "error" | "success" | "note" | "tip" | "custom";
export type MDASTCalloutNode = {
  type: "callout-container";
  variant: CalloutVariant;
  icon: string;
};
export type MastNodeTextNodeType = MdastNode["type"];
export type MdastParagraph = {
  type: "paragraph";
  children: MdastNode[];
  format?: string;
  indent?: number;
};

const PositionSchema = z.object({
  start: z.object({
    line: z.number(),
    column: z.number(),
    offset: z.number(),
  }),
  end: z.object({
    line: z.number(),
    column: z.number(),
    offset: z.number(),
  }),
});

const MDASTAttributeValueExpressionSchema = z.object({
  type: z.literal("mdxJsxAttributeValueExpression"),
  value: z.string(),
  data: z.unknown().optional(),
});

const MDASTAttributeSchema = z.object({
  type: z.literal("mdxJsxAttribute"),
  name: z.string(),
  value: z.union([z.string(), MDASTAttributeValueExpressionSchema]).nullable().optional(),
  position: PositionSchema.optional(),
});

const PositionedSchema = z.object({
  position: PositionSchema.optional(),
});

const MDASTTextNodeSchema = PositionedSchema.extend({
  type: z.literal("text"),
  value: z.string(),
});

const MDASTBreakNodeSchema = PositionedSchema.extend({
  type: z.literal("break"),
});

const MDASTJSXBaseSchema = PositionedSchema.extend({
  name: z.string(),
  attributes: z.array(MDASTAttributeSchema).optional(),
  children: z.array(z.unknown()),
});

const MDASTJSXTextNodeSchema = MDASTJSXBaseSchema.extend({
  type: z.literal("mdxJsxTextElement"),
});

const MDASTParagraphSchema = MDASTJSXBaseSchema.extend({
  type: z.literal("paragraph"),
});

const MDASTJSXFlowNodeSchema = MDASTJSXBaseSchema.extend({
  type: z.literal("mdxJsxFlowElement"),
});

const MDASTRootNodeSchema = z.object({
  type: z.literal("root"),
  children: z.array(z.unknown()),
});

export type Position = z.infer<typeof PositionSchema>;
export type MDASTAttribute = z.infer<typeof MDASTAttributeSchema>;
export type MDASTTextNode = z.infer<typeof MDASTTextNodeSchema>;
export type MDASTBreakNode = z.infer<typeof MDASTBreakNodeSchema>;
export type MDASTJSXTextNode = z.infer<typeof MDASTJSXTextNodeSchema>;
export type MDASTJSXFlowNode = z.infer<typeof MDASTJSXFlowNodeSchema>;
export type MDASTParagraphNode = z.infer<typeof MDASTParagraphSchema>;
export type MDASTInlineCodeNode = z.infer<typeof PositionedSchema> & { type: "inlineCode"; value: string };
export type MDASTCodeNode = z.infer<typeof PositionedSchema> & { type: "code"; lang?: string | null; value: string };
export type MDASTFormattingNode = z.infer<typeof PositionedSchema> & {
  type: "strong" | "emphasis" | "delete";
  children: MDASTNode[];
};
export type MDASTLinkNode = z.infer<typeof PositionedSchema> & {
  type: "link";
  url: string;
  title?: string | null;
  children: MDASTNode[];
};
export type MDASTImageNode = z.infer<typeof PositionedSchema> & {
  type: "image";
  url: string;
  alt?: string | null;
  title?: string | null;
};
export type MDASTNode =
  | MDASTTextNode
  | MDASTBreakNode
  | MDASTInlineCodeNode
  | MDASTCodeNode
  | MDASTFormattingNode
  | MDASTLinkNode
  | MDASTImageNode
  | MDASTTableNode
  | MDASTTableRowNode
  | MDASTTableCellNode
  | MDASTJSXFlowNode
  | MDASTJSXTextNode
  | MDASTParagraphNode;
export type MDASTRootNode = z.infer<typeof MDASTRootNodeSchema>;

export {
  PositionSchema,
  MDASTAttributeSchema,
  MDASTTextNodeSchema,
  MDASTBreakNodeSchema,
  MDASTJSXTextNodeSchema,
  MDASTJSXFlowNodeSchema,
  MDASTRootNodeSchema,
};
