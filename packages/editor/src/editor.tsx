import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { LexicalExtensionComposer } from "@lexical/react/LexicalExtensionComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $convertFromMarkdownString, $convertToMarkdownString } from "@lexical/markdown";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { type EditorAppearance, type EditorWidth, editorWidthMap } from "./config/editor-width";
import { appExtension } from "./config/extension";
import { LexicalPlugins } from "./plugins";
import { EditablePlugin } from "./plugins/editable-plugin";
import { MD_TRANSFORMERS } from "./plugins/markdown-plugin";

export { editorWidthMap };

export type EditorProps = {
  appearance?: EditorAppearance;
  width?: EditorWidth;
  editable?: boolean;
  className?: string;
  placeholder?: string;
  initialContent?: string;
  onChange?: (markdown: string) => void;
};

function ContentBridgePlugin({
  initialContent,
  onChange,
}: {
  initialContent?: string;
  onChange?: (markdown: string) => void;
}) {
  const [editor] = useLexicalComposerContext();
  const isInitializedRef = useRef(false);

  useEffect(() => {
    if (!isInitializedRef.current && initialContent !== undefined) {
      isInitializedRef.current = true;
      editor.update(() => {
        $convertFromMarkdownString(initialContent, MD_TRANSFORMERS);
      });
    }
  }, [editor, initialContent]);

  return onChange ? (
    <OnChangePlugin
      onChange={(editorState) => {
        editorState.read(() => {
          const markdown = $convertToMarkdownString(MD_TRANSFORMERS);
          onChange(markdown);
        });
      }}
    />
  ) : null;
}

const editorAppearanceMap: Record<EditorAppearance, CSSProperties> = {
  compact: {
    "--text-base": "16px",
    "--code-font-size": "14px",
    "--editor-line-height": "1.65",
    "--editor-paragraph-margin-y": "1.5rem",
    "--editor-br-height": "8px",
    "--editor-h1-size": "1.85rem",
    "--editor-h1-mt": "2rem",
    "--editor-h1-mb": "0.5rem",
    "--editor-h2-size": "1.5rem",
    "--editor-h2-mt": "1.75rem",
    "--editor-h2-mb": "0.375rem",
    "--editor-h3-size": "1.5rem",
    "--editor-h3-mt": "1rem",
    "--editor-h3-mb": "0.25rem",
  } as CSSProperties,
  regular: {
    "--text-base": "18px",
    "--code-font-size": "16px",
    "--editor-line-height": "1.6",
    "--editor-paragraph-margin-y": "1.5rem",
    "--editor-br-height": "10px",
    "--editor-h1-size": "2.25rem",
    "--editor-h1-mt": "2.25rem",
    "--editor-h1-mb": "0.75rem",
    "--editor-h2-size": "1.75rem",
    "--editor-h2-mt": "2.75rem",
    "--editor-h2-mb": "0.625rem",
    "--editor-h3-size": "1.375rem",
    "--editor-h3-mt": "2rem",
    "--editor-h3-mb": "0.5rem",
  } as CSSProperties,
  comfortable: {
    "--text-base": "21px",
    "--code-font-size": "18px",
    "--editor-line-height": "1.5",
    "--editor-paragraph-margin-y": "2rem",
    "--editor-br-height": "15px",
    "--editor-h1-size": "3rem",
    "--editor-h1-mt": "3rem",
    "--editor-h1-mb": "1rem",
    "--editor-h2-size": "2.5rem",
    "--editor-h2-mt": "3rem",
    "--editor-h2-mb": "1rem",
    "--editor-h3-size": "2rem",
    "--editor-h3-mt": "2.5rem",
    "--editor-h3-mb": "0.75rem",
  } as CSSProperties,
};

export function Editor({
  appearance = "comfortable",
  width = "comfortable",
  editable = true,
  className = "",
  placeholder = "Type something or / to list commands",
  initialContent,
  onChange,
}: EditorProps) {
  const [floatingAnchorElem, setFloatingAnchorElem] = useState<HTMLDivElement | null>(null);

  const editorStyle = {
    ...editorAppearanceMap[appearance],
    maxWidth: editorWidthMap[width],
  } as CSSProperties;

  const onRef = (_floatingAnchorElem: HTMLDivElement) => {
    if (_floatingAnchorElem !== null) {
      setFloatingAnchorElem(_floatingAnchorElem);
    }
  };

  return (
    <div className={`z-0 w-full ${className ?? ""}`.trim()}>
      <div className="flex w-full items-start justify-center px-4 pb-10 pt-12 md:px-6">
        <div className="w-full" style={editorStyle}>
          <LexicalExtensionComposer extension={appExtension} contentEditable={null}>
            <EditablePlugin editable={editable} />
            <ContentBridgePlugin initialContent={initialContent} onChange={onChange} />
            <div className="relative editor-wrapper">
              <div className="editor-content">
                <RichTextPlugin
                  contentEditable={
                    <div>
                      <div ref={onRef} className="relative">
                        <ContentEditable
                          className="editor-block border-none"
                          spellCheck={false}
                          aria-placeholder={placeholder}
                          placeholder={<div className="editor-placeholder">{placeholder}</div>}
                        />
                      </div>
                    </div>
                  }
                  ErrorBoundary={LexicalErrorBoundary}
                />
              </div>
              <LexicalPlugins floatingAnchorElem={floatingAnchorElem} />
            </div>
          </LexicalExtensionComposer>
        </div>
      </div>
    </div>
  );
}

export { Editor as PagewriteEditor };
