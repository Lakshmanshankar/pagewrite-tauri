import type { SerializedLexicalNode } from "lexical";
import { describe, expect, it } from "vitest";
import { convertToMDAST } from "./index";
import { createEditorState, createParagraph, createText } from "./test-helpers";

describe("convertToMDAST paragraphs", () => {
  it("uses native paragraphs for plain text", () => {
    const result = convertToMDAST(createEditorState([createParagraph([createText("Hello world")])]));

    expect(result).toMatchObject({
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "Hello world" }],
        },
      ],
    });
  });

  it("keeps empty lines as native paragraphs", () => {
    const result = convertToMDAST(createEditorState([createParagraph([])]));

    expect(result.children[0]).toMatchObject({
      type: "paragraph",
      children: [],
    });
  });

  it("keeps aligned paragraphs as native paragraphs with metadata", () => {
    const result = convertToMDAST(createEditorState([createParagraph([createText("Centered")], { format: "center" })]));

    expect(result.children[0]).toMatchObject({
      type: "paragraph",
      format: "center",
      indent: 0,
    });
  });

  it("uses break nodes for shift-enter", () => {
    const result = convertToMDAST(
      createEditorState([
        createParagraph([
          createText("alpha"),
          { type: "linebreak", version: 1 } as SerializedLexicalNode,
          createText("beta"),
        ]),
      ]),
    );

    expect(result).toMatchObject({
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "alpha" }, { type: "break" }, { type: "text", value: "beta" }],
        },
      ],
    });
  });

  it("keeps links inside paragraph nodes", () => {
    const result = convertToMDAST(
      createEditorState([
        createParagraph([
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

    expect(result).toMatchObject({
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "link",
              url: "https://example.com",
              children: [{ type: "text", value: "Example" }],
            },
          ],
        },
      ],
    });
  });

  it("wraps top-level images in paragraphs", () => {
    const result = convertToMDAST(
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

    expect(result).toMatchObject({
      children: [
        {
          type: "paragraph",
          children: [{ type: "image", url: "/diagram.png", alt: "diagram" }],
        },
      ],
    });
  });
});

describe("convertToMDAST headings and code", () => {
  it("converts headings to native heading nodes", () => {
    const result = convertToMDAST(
      createEditorState([
        {
          children: [createText("Section")],
          direction: null,
          format: "",
          indent: 0,
          type: "heading",
          version: 1,
          tag: "h2",
        } as SerializedLexicalNode,
      ]),
    );

    expect(result).toMatchObject({
      children: [
        {
          type: "heading",
          depth: 2,
          children: [{ type: "text", value: "Section" }],
        },
      ],
    });
  });

  it("converts lexical code nodes to mdast code blocks", () => {
    const result = convertToMDAST(
      createEditorState([
        {
          children: [
            {
              detail: 0,
              format: 0,
              mode: "normal",
              style: "",
              text: "master -> ..c..c.. (feature A)",
              type: "code-highlight",
              version: 1,
            },
            { type: "linebreak", version: 1 },
            {
              detail: 0,
              format: 0,
              mode: "normal",
              style: "",
              text: "master -> ..c..c.. (feature A) -> ..c..c.. (feature B)",
              type: "code-highlight",
              version: 1,
            },
          ],
          direction: null,
          format: "start",
          indent: 0,
          type: "code",
          version: 1,
          language: "plaintext",
          theme: "github-dark",
        } as SerializedLexicalNode,
      ]),
    );

    expect(result).toMatchObject({
      children: [
        {
          type: "code",
          lang: "plaintext",
          format: "start",
          value: "master -> ..c..c.. (feature A)\nmaster -> ..c..c.. (feature A) -> ..c..c.. (feature B)",
        },
      ],
    });
  });
});
