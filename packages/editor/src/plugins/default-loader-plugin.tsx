import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import type { SerializedEditorState } from "lexical";
import { useEffect } from "react";
import { DEFAULT_EDITOR_STATE } from "./../config/default-editor";

export function InitialStatePlugin() {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    const editorState = editor.parseEditorState(DEFAULT_EDITOR_STATE as SerializedEditorState);
    editor.setEditorState(editorState);
  }, [editor]);

  return null;
}
