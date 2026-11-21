import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $createNodeSelection,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  COMMAND_PRIORITY_HIGH,
  KEY_DOWN_COMMAND,
} from "lexical";
import { useEffect } from "react";
import { $createInlineMathNode } from "../nodes/inline-math/inline-math-node";

export function InlineMathPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event: KeyboardEvent) => {
        if (event.key === "$") {
          const selection = $getSelection();
          if ($isRangeSelection(selection) && selection.isCollapsed()) {
            event.preventDefault();
            editor.update(() => {
              const mathNode = $createInlineMathNode("");
              const sel = $getSelection();
              if ($isRangeSelection(sel)) {
                sel.insertNodes([mathNode]);
                const nodeSelection = $createNodeSelection();
                nodeSelection.add(mathNode.getKey());
                $setSelection(nodeSelection);
              }
            });
            return true;
          }
        }
        return false;
      },
      COMMAND_PRIORITY_HIGH,
    );
  }, [editor]);

  return null;
}
