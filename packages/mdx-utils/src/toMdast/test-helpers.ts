import type { SerializedEditorState, SerializedLexicalNode } from "lexical";

export const createText = (text: string, format = 0) => ({
  detail: 0,
  format,
  mode: "normal",
  style: "",
  text,
  type: "text" as const,
  version: 1,
});

export const createParagraph = (children: SerializedLexicalNode[], overrides: Record<string, unknown> = {}) =>
  ({
    children,
    direction: null,
    format: "",
    indent: 0,
    type: "paragraph",
    version: 1,
    textFormat: 0,
    textStyle: "",
    ...overrides,
  }) as SerializedLexicalNode;

export const createListItem = (children: SerializedLexicalNode[], overrides: Record<string, unknown> = {}) =>
  ({
    checked: undefined,
    children,
    direction: null,
    format: "",
    indent: 0,
    type: "listitem",
    value: 1,
    version: 1,
    ...overrides,
  }) as SerializedLexicalNode;

export const createList = (
  children: SerializedLexicalNode[],
  overrides: { listType?: "number" | "bullet" | "check"; start?: number; tag?: "ol" | "ul" } & Record<
    string,
    unknown
  > = {},
) =>
  ({
    children,
    direction: null,
    format: "",
    indent: 0,
    listType: "number",
    start: 1,
    tag: "ol",
    type: "list",
    version: 1,
    ...overrides,
  }) as SerializedLexicalNode;

export const createEditorState = (children: SerializedLexicalNode[]) =>
  ({
    root: {
      children,
      direction: null,
      format: "",
      indent: 0,
      type: "root",
      version: 1,
    },
  }) as SerializedEditorState;
