import { mergeRegister } from "@lexical/utils";
import {
  $createParagraphNode,
  $createTextNode,
  $getSelection,
  $insertNodes,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  createCommand,
  defineExtension,
  type LexicalCommand,
} from "lexical";
import { registerContainerKeyboardShortcuts } from "../../utils/container-keyboard";
import { $createExpandNode, $isExpandNode, ExpandNode } from "./expand-node";

export const INSERT_EXPAND_COMMAND: LexicalCommand<{ title?: string }> = createCommand("INSERT_EXPAND_COMMAND");

export const expandExtension = defineExtension({
  name: "expand-extension",
  nodes: [ExpandNode],
  register: (editor) => {
    return mergeRegister(
      editor.registerCommand(
        INSERT_EXPAND_COMMAND,
        (payload) => {
          const title = payload?.title || "Expand";
          const selection = $getSelection();
          if ($isRangeSelection(selection)) {
            const expandNode = $createExpandNode(title, true);
            const paragraph = $createParagraphNode().append($createTextNode(""));
            expandNode.append(paragraph);
            $insertNodes([expandNode]);
            paragraph.selectEnd();
          }
          return true;
        },
        COMMAND_PRIORITY_LOW,
      ),
      registerContainerKeyboardShortcuts(editor, {
        isTargetNode: $isExpandNode,
      }),
    );
  },
});
