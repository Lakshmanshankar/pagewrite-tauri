import { $convertFromMarkdownString, $convertToMarkdownString } from "@lexical/markdown";
import type { LexicalEditor } from "lexical";
import { DEFAULT_TRANSFORMERS } from "./transformers.js";

export function exportEditorToMarkdown(editor: LexicalEditor): string {
  let markdown = "";
  editor.getEditorState().read(() => {
    markdown = $convertToMarkdownString(DEFAULT_TRANSFORMERS);
  });
  return markdown;
}

export function importMarkdownToEditor(editor: LexicalEditor, markdown: string): void {
  editor.update(() => {
    $convertFromMarkdownString(markdown, DEFAULT_TRANSFORMERS);
  });
}
