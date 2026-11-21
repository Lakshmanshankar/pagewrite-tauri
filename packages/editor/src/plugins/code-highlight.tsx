import { useTheme } from "@pagewrite/ui/hooks/theme";
import { $isCodeNode } from "@lexical/code";
import { registerCodeHighlighting, ShikiTokenizer } from "@lexical/code-shiki";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getRoot,
  $isElementNode,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
  type LexicalCommand,
  type LexicalEditor,
  type LexicalNode,
} from "lexical";
import type { JSX } from "react";
import { useEffect } from "react";

function getShikiTheme(theme: "dark" | "light") {
  return theme === "dark" ? "github-dark" : "github-light";
}

export const REHIGHLIGHT_CODE_BLOCKS_COMMAND: LexicalCommand<void> = createCommand("REHIGHLIGHT_CODE_BLOCKS_COMMAND");

function updateCodeNodeThemes(editor: LexicalEditor, shikiTheme: string, forceRefresh = false) {
  editor.update(() => {
    const stack: LexicalNode[] = [...$getRoot().getChildren()];

    while (stack.length > 0) {
      const node = stack.pop();
      if (!node) continue;

      if ($isCodeNode(node)) {
        if (forceRefresh && node.getTheme() === shikiTheme) {
          node.setTheme(shikiTheme === "github-dark" ? "github-light" : "github-dark");
        }
        node.setTheme(shikiTheme);
      }

      if ($isElementNode(node)) {
        stack.push(...node.getChildren());
      }
    }
  });
}

export function CodeHighlightCustomPlugin(): JSX.Element | null {
  const [editor] = useLexicalComposerContext();
  const { resolvedTheme, isResolved } = useTheme();
  const shikiTheme = getShikiTheme(resolvedTheme);

  useEffect(() => {
    if (!isResolved) return;

    updateCodeNodeThemes(editor, shikiTheme);

    const unregisterCommand = editor.registerCommand(
      REHIGHLIGHT_CODE_BLOCKS_COMMAND,
      () => {
        updateCodeNodeThemes(editor, shikiTheme, true);
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    );

    const unregisterHighlighting = registerCodeHighlighting(editor, {
      ...ShikiTokenizer,
      defaultTheme: shikiTheme,
    });

    return () => {
      unregisterCommand();
      unregisterHighlighting();
    };
  }, [editor, isResolved, shikiTheme]);

  return null;
}
