export type EditorWidthPreset = "blog" | "comfortable" | "docs";
export type EditorWidth = EditorWidthPreset | (string & {});
export type EditorAppearance = "compact" | "regular" | "comfortable";

export const editorWidthMap: Record<EditorWidthPreset, string> = {
  blog: "680px",
  comfortable: "720px",
  docs: "800px",
};

export const DEFAULT_EDITOR_WIDTH: EditorWidthPreset = "docs";

export const getEditorContentMaxWidth = (width?: EditorWidth): string => {
  if (!width) return editorWidthMap[DEFAULT_EDITOR_WIDTH];
  return width in editorWidthMap ? editorWidthMap[width as EditorWidthPreset] : width;
};

export const getEditorContentMaxWidthNumber = (width?: EditorWidth): number => {
  return Number.parseInt(getEditorContentMaxWidth(width), 10);
};
