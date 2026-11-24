import { describe, expect, it } from "vitest";
import { createEditor, $getRoot, $createTextNode } from "lexical";
import { registerCodeHighlighting, ShikiTokenizer } from "@lexical/code-shiki";
import { CodeBlockNode, $createCodeBlockNode } from "../nodes/code-block.js";
import { CodeHighlightNode } from "@lexical/code";
import { theme } from "../config/theme.js";

describe("Code block syntax highlighting", () => {
  it("tokenizes code into CodeHighlightNode with Shiki styles", async () => {
    const editor = createEditor({
      theme,
      nodes: [CodeBlockNode, CodeHighlightNode],
    });

    const unregister = registerCodeHighlighting(editor, {
      ...ShikiTokenizer,
      defaultTheme: "github-dark",
    });

    editor.update(() => {
      const root = $getRoot();
      const codeBlock = $createCodeBlockNode("javascript");
      const text = $createTextNode("const answer = 42;");
      codeBlock.append(text);
      root.append(codeBlock);
    });

    // Wait for Shiki language and theme loading
    await new Promise((resolve) => setTimeout(resolve, 800));

    editor.getEditorState().read(() => {
      const root = $getRoot();
      const codeBlock = root.getFirstChild() as CodeBlockNode;
      expect(codeBlock).toBeDefined();
      expect(codeBlock.getLanguage()).toBe("javascript");

      const children = codeBlock.getChildren();
      const highlightNodes = children.filter((c) => c.getType() === "code-highlight");

      // Verify that code tokens were created
      expect(highlightNodes.length).toBeGreaterThan(0);

      // Verify styles were attached
      const hasStyles = highlightNodes.some((node) => {
        const style = (node as any).getStyle?.();
        return style && style.includes("color:");
      });
      expect(hasStyles).toBe(true);
    });

    unregister();
  });
});
