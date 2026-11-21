import { Tooltip, TooltipContent, TooltipTrigger } from "@pagewrite/ui/components/ui/tooltip";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import type { LexicalEditor } from "lexical";
import { Lock, Unlock } from "lucide-react";
import { useCallback, useState } from "react";
import { Github } from "../icons/Github";

interface CounterCharacterPluginProps {
  charset?: "UTF-8" | "UTF-16";
  sendEditorState?: (editor: LexicalEditor) => void;
}

const SHOW_GITHUB_LINK = false;

export function CountCharacterPlugin({ sendEditorState }: CounterCharacterPluginProps) {
  const [editor] = useLexicalComposerContext();
  const [isEditable, setIsEditable] = useState(() => editor.isEditable());

  const handleToggleEditable = useCallback(() => {
    const newEditableState = !editor.isEditable();

    // Send latest editor state to commenting validation server
    if (newEditableState && sendEditorState) {
      sendEditorState(editor);
    }

    editor.setEditable(newEditableState);
    setIsEditable(newEditableState);
  }, [editor, sendEditorState]);


  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2">
      {SHOW_GITHUB_LINK ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <a
              href="https://github.com/lakshmanshankar/inferno"
              target="_blank"
              rel="noreferrer"
              className="text-foreground hover:text-foreground/80 transition-colors"
            >
              <Github className="size-5" />
            </a>
          </TooltipTrigger>
          <TooltipContent>
            <p>View source on GitHub</p>
          </TooltipContent>
        </Tooltip>
      ) : null}

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={handleToggleEditable}
            type="button"
            className="bg-background/90 text-foreground hover:text-foreground/80 inline-flex size-8 items-center justify-center rounded-md border border-border shadow-sm transition-colors backdrop-blur-sm"
            aria-label={isEditable ? "Switch to view mode" : "Switch to edit mode"}
          >
            {isEditable ? <Unlock className="size-4" /> : <Lock className="size-4" />}
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{isEditable ? "Click to switch to read-only mode" : "Click to switch to editable mode"}</p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
