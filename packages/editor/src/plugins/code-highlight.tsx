import { $isCodeNode } from "@lexical/code";
import { registerCodeHighlighting, ShikiTokenizer } from "@lexical/code-shiki";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useTheme } from "@pagewrite/ui/hooks/theme";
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
import { useEffect, useState } from "react";

function getShikiTheme(theme?: "dark" | "light") {
  return theme === "dark" ? "github-dark" : "github-light";
}

function getSystemTheme(): "dark" | "light" {
  if (typeof document !== "undefined") {
    if (document.documentElement.classList.contains("dark")) return "dark";
    if (document.documentElement.classList.contains("light")) return "light";
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
  }
  return "dark";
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
  const themeContext = useTheme();

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    return themeContext?.resolvedTheme || getSystemTheme();
  });

  useEffect(() => {
    if (typeof document === "undefined") return;

    const handleThemeChange = () => {
      const current = document.documentElement.classList.contains("dark")
        ? "dark"
        : document.documentElement.classList.contains("light")
          ? "light"
          : (themeContext?.resolvedTheme || getSystemTheme());
      setTheme((prev) => (prev !== current ? current : prev));
    };

    handleThemeChange();

    const observer = new MutationObserver(handleThemeChange);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const mediaQuery = window.matchMedia?.("(prefers-color-scheme: dark)");
    mediaQuery?.addEventListener?.("change", handleThemeChange);
    window.addEventListener("storage", handleThemeChange);

    return () => {
      observer.disconnect();
      mediaQuery?.removeEventListener?.("change", handleThemeChange);
      window.removeEventListener("storage", handleThemeChange);
    };
  }, [themeContext?.resolvedTheme]);

  const shikiTheme = getShikiTheme(theme);

  useEffect(() => {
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
  }, [editor, shikiTheme]);

  return null;
}
