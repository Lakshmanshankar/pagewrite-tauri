import type { SerializedLexicalNode } from "lexical";
import { describe, expect, it } from "vitest";
import { convertToMDX } from "./index";
import { createEditorState, createParagraph, createText } from "./test-helpers";

describe("convertToMDX headings", () => {
  it("serializes plain headings as markdown", async () => {
    const result = await convertToMDX(
      createEditorState([
        {
          children: [createText("Section")],
          direction: null,
          format: "",
          indent: 0,
          type: "heading",
          version: 1,
          tag: "h3",
        } as SerializedLexicalNode,
      ]),
    );

    expect(result).toBe("### Section");
  });

  it("serializes headings with shift-enter as html headings", async () => {
    const result = await convertToMDX(
      createEditorState([
        {
          children: [
            createText("👉 Quick "),
            { type: "linebreak", version: 1 } as SerializedLexicalNode,
            createText("toggle"),
          ],
          direction: null,
          format: "",
          indent: 0,
          type: "heading",
          version: 1,
          tag: "h3",
        } as SerializedLexicalNode,
      ]),
    );

    expect(result).toBe("<h3>👉 Quick <br />toggle</h3>");
  });
});

describe("convertToMDX paragraphs", () => {
  it("serializes empty paragraphs as a spacer component", async () => {
    const result = await convertToMDX(createEditorState([createParagraph([])]));
    expect(result).toBe("<Spacer />");
  });

  it("serializes aligned paragraphs as raw HTML", async () => {
    const result = await convertToMDX(
      createEditorState([createParagraph([createText("Centered")], { format: "center" })]),
    );

    expect(result).toBe('<p class="text-center indent-0">Centered</p>');
  });

  it("does not serialize default start-aligned paragraphs as raw HTML", async () => {
    const result = await convertToMDX(
      createEditorState([createParagraph([createText("Default paragraph")], { format: "start", indent: 0 })]),
    );

    expect(result).toBe("Default paragraph");
  });

  it("uses markdown markers for bold italic and inline code inside html blocks", async () => {
    const result = await convertToMDX(
      createEditorState([
        createParagraph([createText("Bold", 1), createText(" Italic", 2), createText(" Code", 16)], {
          format: "center",
        }),
      ]),
    );

    expect(result).toBe('<p class="text-center indent-0">**Bold** *Italic* `Code`</p>');
  });

  it("serializes shift-enter as markdown hard breaks", async () => {
    const result = await convertToMDX(
      createEditorState([
        createParagraph([
          createText("alpha"),
          { type: "linebreak", version: 1 } as SerializedLexicalNode,
          createText("beta"),
        ]),
      ]),
    );

    expect(result).toBe("alpha\\\nbeta");
  });

  it("preserves whitespace-only text nodes between formatted runs", async () => {
    const result = await convertToMDX(
      createEditorState([
        createParagraph([
          createText("The conversion has no "),
          createText("problem", 3),
          createText(". "),
          createText("But", 3),
          createText(" "),
          createText("it", 1),
          createText(" "),
          createText("pretends", 2),
          createText(" to be"),
        ]),
      ]),
    );

    expect(result).toBe("The conversion has no ***problem***. ***But*** **it** *pretends* to be");
  });

  it("separates markdown paragraphs with a blank line", async () => {
    const result = await convertToMDX(
      createEditorState([
        createParagraph([createText("First paragraph")]),
        createParagraph([createText("Second paragraph")]),
      ]),
    );

    expect(result).toBe("First paragraph\n\nSecond paragraph");
  });

  it("serializes inline links as markdown links", async () => {
    const result = await convertToMDX(
      createEditorState([
        createParagraph([
          createText("Visit "),
          {
            type: "link",
            url: "https://example.com",
            title: null,
            target: null,
            rel: null,
            children: [createText("Example")],
            direction: null,
            format: "",
            indent: 0,
            version: 1,
          } as SerializedLexicalNode,
        ]),
      ]),
    );

    expect(result).toBe("Visit [Example](https://example.com)");
  });

  it("serializes simple images as raw HTML images", async () => {
    const result = await convertToMDX(
      createEditorState([
        {
          type: "image",
          version: 1,
          altText: "diagram",
          caption: null,
          height: null,
          maxWidth: null,
          src: "/diagram.png",
          darkModeSrc: null,
          width: null,
          alignment: null,
        } as SerializedLexicalNode,
      ]),
    );

    expect(result).toBe('<p><img src="/diagram.png" alt="diagram" /></p>');
  });
});
