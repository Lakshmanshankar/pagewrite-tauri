import { $createCodeNode, $isCodeNode, CodeHighlightNode, CodeNode } from "@lexical/code";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { PlainTextPlugin } from "@lexical/react/LexicalPlainTextPlugin";
import { $createTextNode, $getRoot } from "lexical";
import { useEffect, useRef } from "react";
import { theme } from "./config/theme";
import { CodeHighlightCustomPlugin, REHIGHLIGHT_CODE_BLOCKS_COMMAND } from "./plugins/code-highlight";

export type SourceCodeEditorProps = {
  value: string;
  language?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
};

function SourceCodeBridgePlugin({
  value,
  language,
  onChange,
}: {
  value: string;
  language: string;
  onChange?: (value: string) => void;
}) {
  const [editor] = useLexicalComposerContext();
  const isHydratingRef = useRef(false);
  const lastEmittedRef = useRef<string | null>(null);

  useEffect(() => {
    if (value === lastEmittedRef.current) return;

    isHydratingRef.current = true;
    lastEmittedRef.current = value;
    try {
      editor.update(() => {
        const root = $getRoot();
        const firstChild = root.getFirstChild();
        if ($isCodeNode(firstChild) && root.getChildrenSize() === 1) {
          if (firstChild.getTextContent() !== value) {
            firstChild.clear();
            if (value.length > 0) {
              firstChild.append($createTextNode(value));
            }
          }
          if (firstChild.getLanguage() !== language) {
            firstChild.setLanguage(language);
          }
        } else {
          root.clear();
          const codeNode = $createCodeNode(language);
          if (value.length > 0) {
            codeNode.append($createTextNode(value));
          }
          root.append(codeNode);
        }
      });
      editor.dispatchCommand(REHIGHLIGHT_CODE_BLOCKS_COMMAND, undefined);
    } finally {
      isHydratingRef.current = false;
    }
  }, [editor, value, language]);

  return onChange ? (
    <OnChangePlugin
      ignoreSelectionChange
      ignoreHistoryMergeTagChange
      onChange={(editorState) => {
        if (isHydratingRef.current) return;
        editorState.read(() => {
          const text = $getRoot().getTextContent();
          if (text !== lastEmittedRef.current) {
            lastEmittedRef.current = text;
            onChange(text);
          }
        });
      }}
    />
  ) : null;
}

export function SourceCodeEditor({
  value,
  language = "markdown",
  onChange,
  placeholder = "Write Markdown or MDX...",
  className = "",
}: SourceCodeEditorProps) {
  const initialConfig = {
    namespace: "PagewriteSourceCode",
    theme,
    nodes: [CodeNode, CodeHighlightNode],
    onError: (error: Error) => {
      console.error(error);
    },
  };

  return (
    <div
      className={`relative h-full w-full font-mono text-sm leading-relaxed ${className}`.trim()}
      style={{ fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)' }}
    >
      <LexicalComposer initialConfig={initialConfig}>
        <HistoryPlugin />
        <CodeHighlightCustomPlugin />
        <SourceCodeBridgePlugin value={value} language={language} onChange={onChange} />
        <PlainTextPlugin
          contentEditable={
            <ContentEditable
              className="min-h-full w-full resize-none bg-transparent p-0 font-mono text-sm leading-relaxed outline-none"
              style={{ fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)' }}
              spellCheck={false}
              aria-placeholder={placeholder}
              placeholder={
                <div className="pointer-events-none absolute top-0 left-0 font-mono text-sm text-muted-foreground">
                  {placeholder}
                </div>
              }
            />
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
      </LexicalComposer>
    </div>
  );
}
