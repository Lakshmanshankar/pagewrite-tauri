import { describe, expect, it } from "vitest";
import { createEditor, $getRoot, $createTextNode, $getNodeByKey, $createParagraphNode, ParagraphNode } from "lexical";
import { LinkNode, $createLinkNode, $isLinkNode } from "@lexical/link";
import { theme } from "../config/theme.js";

describe("Link node and editing operations", () => {
  it("edits the whole link without requiring text selection", () => {
    const editor = createEditor({
      theme,
      nodes: [ParagraphNode, LinkNode],
    });

    let linkKey = "";

    editor.update(
      () => {
        const root = $getRoot();
        const paragraph = $createParagraphNode();
        const link = $createLinkNode("https://old-link.com");
        const text = $createTextNode("Click here to visit");
        link.append(text);
        paragraph.append(link);
        root.append(paragraph);
        linkKey = link.getKey();
      },
      { discrete: true },
    );

    editor.getEditorState().read(() => {
      const node = $getNodeByKey(linkKey) as LinkNode;
      expect(node).toBeDefined();
      expect(node.getURL()).toBe("https://old-link.com");
      expect(node.getTextContent()).toBe("Click here to visit");
    });

    // Update the whole link directly (banner save action)
    editor.update(
      () => {
        const node = $getNodeByKey(linkKey);
        if (node && $isLinkNode(node)) {
          node.setURL("https://new-link.com");
        }
      },
      { discrete: true },
    );

    editor.getEditorState().read(() => {
      const node = $getNodeByKey(linkKey) as LinkNode;
      expect(node).toBeDefined();
      expect(node.getURL()).toBe("https://new-link.com");
      // Entire text content remains intact
      expect(node.getTextContent()).toBe("Click here to visit");
    });
  });

  it("unlinks the whole link while preserving text without range selection", () => {
    const editor = createEditor({
      theme,
      nodes: [ParagraphNode, LinkNode],
    });

    let linkKey = "";

    editor.update(
      () => {
        const root = $getRoot();
        const paragraph = $createParagraphNode();
        const link = $createLinkNode("https://example.com");
        const text = $createTextNode("Preserved text");
        link.append(text);
        paragraph.append(link);
        root.append(paragraph);
        linkKey = link.getKey();
      },
      { discrete: true },
    );

    // Unlink the whole link (banner unlink action)
    editor.update(
      () => {
        const node = $getNodeByKey(linkKey);
        if (node && $isLinkNode(node)) {
          const children = node.getChildren();
          for (const child of children) {
            node.insertBefore(child);
          }
          node.remove();
        }
      },
      { discrete: true },
    );

    editor.getEditorState().read(() => {
      const root = $getRoot();
      const paragraph = root.getFirstChild() as ParagraphNode;
      expect(paragraph).toBeDefined();
      const firstChild = paragraph.getFirstChild();
      expect(firstChild).toBeDefined();
      expect($isLinkNode(firstChild)).toBe(false);
      expect(firstChild?.getTextContent()).toBe("Preserved text");
    });
  });

  it("merges adjacent link nodes with the same URL", () => {
    const editor = createEditor({
      theme,
      nodes: [ParagraphNode, LinkNode],
    });

    // Register link merge node transform matching LinkPlugin
    const unregister = editor.registerNodeTransform(LinkNode, (linkNode: LinkNode) => {
      let current = linkNode;

      const previous = current.getPreviousSibling();
      if ($isLinkNode(previous) && previous.getURL() === current.getURL()) {
        previous.append(...current.getChildren());
        current.remove();
        current = previous;
      }

      let next = current.getNextSibling();
      while ($isLinkNode(next) && next.getURL() === current.getURL()) {
        current.append(...next.getChildren());
        const toRemove = next;
        next = next.getNextSibling();
        toRemove.remove();
      }
    });

    editor.update(
      () => {
        const root = $getRoot();
        const paragraph = $createParagraphNode();
        const link1 = $createLinkNode("https://merged.com");
        link1.append($createTextNode("Part 1 "));
        const link2 = $createLinkNode("https://merged.com");
        link2.append($createTextNode("Part 2"));

        paragraph.append(link1, link2);
        root.append(paragraph);
      },
      { discrete: true },
    );

    editor.getEditorState().read(() => {
      const root = $getRoot();
      const paragraph = root.getFirstChild() as ParagraphNode;
      expect(paragraph).toBeDefined();
      const children = paragraph.getChildren();
      expect(children.length).toBe(1);
      const merged = children[0] as LinkNode;
      expect($isLinkNode(merged)).toBe(true);
      expect(merged.getURL()).toBe("https://merged.com");
      expect(merged.getTextContent()).toBe("Part 1 Part 2");
    });

    unregister();
  });
});
