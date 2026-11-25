import type { SerializedLexicalNode, SerializedParagraphNode } from "lexical";
import { describe, expect, it } from "vitest";
import { convertToLexical } from "../toLexical";
import type { SerializedButtonNode } from "../types/serialized-lexical";
import { convertToMDX } from "./index";
import { convertToButtonNode } from "./mdast/button";
import { createEditorState, createParagraph, createText } from "./test-helpers";

describe("Button MDAST conversion", () => {
  it("converts a SerializedButtonNode to mdxJsxTextElement", () => {
    const serializedNode: SerializedButtonNode = {
      type: "button",
      version: 1,
      text: "Get Started",
      url: "https://inferno.build",
      variant: "secondary",
      target: "_blank",
    };

    const mdastNode = convertToButtonNode(serializedNode);

    expect(mdastNode).toEqual({
      type: "mdxJsxTextElement",
      name: "Button",
      attributes: [
        {
          type: "mdxJsxAttribute",
          name: "link",
          value: "https://inferno.build",
        },
        {
          type: "mdxJsxAttribute",
          name: "variant",
          value: "secondary",
        },
        {
          type: "mdxJsxAttribute",
          name: "target",
          value: "_blank",
        },
      ],
      children: [
        {
          type: "text",
          value: "Get Started",
        },
      ],
    });
  });

  it("omits default attributes when converting to MDAST", () => {
    const serializedNode: SerializedButtonNode = {
      type: "button",
      version: 1,
      text: "Click Me",
      url: "https://example.com",
      variant: "default",
      target: "_self",
    };

    const mdastNode = convertToButtonNode(serializedNode);

    expect(mdastNode).toEqual({
      type: "mdxJsxTextElement",
      name: "Button",
      attributes: [
        {
          type: "mdxJsxAttribute",
          name: "link",
          value: "https://example.com",
        },
      ],
      children: [
        {
          type: "text",
          value: "Click Me",
        },
      ],
    });
  });
});

describe("Button MDX serialization", () => {
  it("serializes an inline button within a paragraph to MDX", async () => {
    const buttonNode: SerializedButtonNode = {
      type: "button",
      version: 1,
      text: "Sign Up",
      url: "https://example.com/signup",
      variant: "default",
      target: "_self",
    };

    const state = createEditorState([
      createParagraph([createText("Click here: "), buttonNode as SerializedLexicalNode]),
    ]);

    const mdx = await convertToMDX(state);
    expect(mdx).toBe('<p>Click here: <Button link="https://example.com/signup">Sign Up</Button></p>');
  });

  it("serializes a button with custom variant and target", async () => {
    const buttonNode: SerializedButtonNode = {
      type: "button",
      version: 1,
      text: "Documentation",
      url: "https://docs.example.com",
      variant: "outline",
      target: "_blank",
    };

    const state = createEditorState([createParagraph([buttonNode as SerializedLexicalNode])]);

    const mdx = await convertToMDX(state);
    expect(mdx).toBe(
      '<p><Button link="https://docs.example.com" variant="outline" target="_blank">Documentation</Button></p>',
    );
  });

  it("supports all button variants in serialization and deserialization", async () => {
    const variants = ["primary", "cta", "link", "destructive", "outline", "ghost", "secondary"] as const;

    for (const variant of variants) {
      const buttonNode: SerializedButtonNode = {
        type: "button",
        version: 1,
        text: `${variant} button`,
        url: `https://example.com/${variant}`,
        variant,
        target: "_self",
      };

      const state = createEditorState([createParagraph([buttonNode as SerializedLexicalNode])]);
      const mdx = await convertToMDX(state);
      expect(mdx).toBe(
        `<p><Button link="https://example.com/${variant}" variant="${variant}">${variant} button</Button></p>`,
      );

      const deserialized = convertToLexical(mdx!);
      const roundtrippedParagraph = deserialized.root.children[0] as SerializedParagraphNode;
      expect(roundtrippedParagraph.children[0]).toEqual(buttonNode);
    }
  });
});

describe("Button MDX to Lexical deserialization", () => {
  it("parses an inline Button JSX element within a paragraph", () => {
    const mdx = `<p>Check this out: <Button link="https://example.com">Explore</Button></p>`;
    const lexical = convertToLexical(mdx);

    expect(lexical.root.children).toHaveLength(1);
    const paragraph = lexical.root.children[0] as SerializedParagraphNode;
    expect(paragraph.type).toBe("paragraph");
    expect(paragraph.children).toHaveLength(2);
    expect(paragraph.children[0]).toMatchObject({
      type: "text",
      text: "Check this out: ",
    });
    expect(paragraph.children[1]).toEqual({
      type: "button",
      version: 1,
      text: "Explore",
      url: "https://example.com",
      variant: "default",
      target: "_self",
    });
  });

  it("supports href attribute as fallback for link", () => {
    const mdx = `<p><Button href="https://fallback.com">Go</Button></p>`;
    const lexical = convertToLexical(mdx);

    const paragraph = lexical.root.children[0] as SerializedParagraphNode;
    expect(paragraph.children[0]).toEqual({
      type: "button",
      version: 1,
      text: "Go",
      url: "https://fallback.com",
      variant: "default",
      target: "_self",
    });
  });

  it("supports standalone Button flow elements", () => {
    const mdx = `<Button link="https://flow.com" variant="secondary">Flow Button</Button>`;
    const lexical = convertToLexical(mdx);

    expect(lexical.root.children).toHaveLength(1);
    const paragraph = lexical.root.children[0] as SerializedParagraphNode;
    expect(paragraph.type).toBe("paragraph");
    expect(paragraph.children[0]).toEqual({
      type: "button",
      version: 1,
      text: "Flow Button",
      url: "https://flow.com",
      variant: "secondary",
      target: "_self",
    });
  });
});

describe("Button MDX roundtrip", () => {
  it("preserves button data across Lexical -> MDX -> Lexical", async () => {
    const initialButton: SerializedButtonNode = {
      type: "button",
      version: 1,
      text: "Launch App",
      url: "https://app.example.com",
      variant: "outline",
      target: "_blank",
    };

    const initialLexical = createEditorState([
      createParagraph([createText("Action: "), initialButton as SerializedLexicalNode]),
    ]);

    const mdx = await convertToMDX(initialLexical);
    const roundtrippedLexical = convertToLexical(mdx!);

    const roundtrippedParagraph = roundtrippedLexical.root.children[0] as SerializedParagraphNode;

    expect(roundtrippedParagraph.children[1]).toEqual(initialButton);
  });
});
