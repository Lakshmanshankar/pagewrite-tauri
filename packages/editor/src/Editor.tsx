import { type InitialConfigType, LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import type { EditorState, LexicalEditor } from "lexical";
import * as React from "react";
import { DEFAULT_NODES } from "./nodes.js";
import { exportEditorToMarkdown, importMarkdownToEditor } from "./serialization.js";
import { defaultEditorTheme } from "./theme.js";
import { DEFAULT_TRANSFORMERS } from "./transformers.js";

export interface PagewriteEditorProps {
  readonly initialContent?: string;
  readonly onChange?: (markdown: string) => void;
  readonly placeholder?: string;
  readonly readOnly?: boolean;
  readonly className?: string;
}

function InitialContentPlugin({ content }: { readonly content?: string }) {
  const [editor] = useLexicalComposerContext();
  const isInitialized = React.useRef(false);

  React.useEffect(() => {
    if (!isInitialized.current && content !== undefined) {
      importMarkdownToEditor(editor, content);
      isInitialized.current = true;
    }
  }, [editor, content]);

  return null;
}

export function PagewriteEditor({
  initialContent = "",
  onChange,
  placeholder = "Write your thoughts or type markdown shortcuts...",
  readOnly = false,
  className = "",
}: PagewriteEditorProps) {
  const initialConfig: InitialConfigType = {
    namespace: "PagewriteEditor",
    theme: defaultEditorTheme,
    nodes: [...DEFAULT_NODES],
    editable: !readOnly,
    onError: (error: Error) => {
      console.error("[PagewriteEditor Error]:", error);
    },
  };

  const handleEditorChange = React.useCallback(
    (_editorState: EditorState, editor: LexicalEditor) => {
      if (!onChange) return;
      const markdown = exportEditorToMarkdown(editor);
      onChange(markdown);
    },
    [onChange],
  );

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <div className={`relative min-h-[300px] w-full ${className}`}>
        <RichTextPlugin
          contentEditable={
            <ContentEditable className="min-h-[300px] w-full outline-none leading-relaxed text-foreground" />
          }
          placeholder={
            <div className="pointer-events-none absolute left-0 top-0 text-muted-foreground select-none">
              {placeholder}
            </div>
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
        <HistoryPlugin />
        <MarkdownShortcutPlugin transformers={DEFAULT_TRANSFORMERS} />
        <OnChangePlugin onChange={handleEditorChange} ignoreSelectionChange />
        <InitialContentPlugin content={initialContent} />
      </div>
    </LexicalComposer>
  );
}
