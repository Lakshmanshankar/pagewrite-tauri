export type EditorWidth = "blog" | "comfortable" | "docs";
export type EditorAppearance = "compact" | "regular" | "comfortable";

export const editorWidthMap: Record<EditorWidth, string> = {
  blog: "680px",
  comfortable: "720px",
  docs: "800px",
};

export const DEFAULT_EDITOR_WIDTH: EditorWidth = "comfortable";

export const getEditorContentMaxWidth = (width?: EditorWidth): string => {
  return (width && editorWidthMap[width]) || editorWidthMap[DEFAULT_EDITOR_WIDTH];
};

export const getEditorContentMaxWidthNumber = (width?: EditorWidth): number => {
  return Number.parseInt(getEditorContentMaxWidth(width), 10);
};
