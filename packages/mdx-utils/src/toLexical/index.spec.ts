import { describe, expect, it } from "vitest";
import { convertToLexical } from "./index";

describe("convertToLexical", () => {
  it("walks mdast paragraphs and html p nodes into lexical paragraphs", () => {
    const mdx = `This si a pargaraph

<Spacer />

<p class="text-center indent-0">This is a paragraph but within html tag because it contains alignment and indentation. </p>

<Spacer />

<p>This is a pargraph with **Bold***Italic*<del>strike</del> and \`code\` blocks. Even combinations too. <u>**BOLDUNDERLINE**</u></p>`;

    expect(convertToLexical(mdx)).toEqual({
      root: {
        children: [
          {
            children: [
              {
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: "This si a pargaraph",
                type: "text",
                version: 1,
              },
            ],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
          {
            children: [],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
          {
            children: [
              {
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: "This is a paragraph but within html tag because it contains alignment and indentation. ",
                type: "text",
                version: 1,
              },
            ],
            direction: null,
            format: "center",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
          {
            children: [],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
          {
            children: [
              {
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: "This is a pargraph with ",
                type: "text",
                version: 1,
              },
              {
                detail: 0,
                format: 1,
                mode: "normal",
                style: "",
                text: "Bold",
                type: "text",
                version: 1,
              },
              {
                detail: 0,
                format: 2,
                mode: "normal",
                style: "",
                text: "Italic",
                type: "text",
                version: 1,
              },
              {
                detail: 0,
                format: 4,
                mode: "normal",
                style: "",
                text: "strike",
                type: "text",
                version: 1,
              },
              {
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: " and ",
                type: "text",
                version: 1,
              },
              {
                detail: 0,
                format: 16,
                mode: "normal",
                style: "",
                text: "code",
                type: "text",
                version: 1,
              },
              {
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: " blocks. Even combinations too. ",
                type: "text",
                version: 1,
              },
              {
                detail: 0,
                format: 9,
                mode: "normal",
                style: "",
                text: "BOLDUNDERLINE",
                type: "text",
                version: 1,
              },
            ],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
        ],
        direction: null,
        format: "",
        indent: 0,
        type: "root",
        version: 1,
      },
    });
  });

  it("unwraps a paragraph whose only child is a jsx p tag", () => {
    const mdx = `<p>THe <u><del>**onsdods**</del></u></p>`;

    expect(convertToLexical(mdx)).toEqual({
      root: {
        children: [
          {
            children: [
              {
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: "THe ",
                type: "text",
                version: 1,
              },
              {
                detail: 0,
                format: 13,
                mode: "normal",
                style: "",
                text: "onsdods",
                type: "text",
                version: 1,
              },
            ],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
        ],
        direction: null,
        format: "",
        indent: 0,
        type: "root",
        version: 1,
      },
    });
  });

  it("parses html headings and flow image nodes wrapped in p tags", () => {
    const mdx = `<h3 class="text-center indent-0">heading 3 center ligng</h3>

<Spacer />

### History

<p><Image altText="Git history image" caption="Image with caption." height="478" maxWidth="1024" src="https://invk935vtx.ufs.sh/f/WLuidxolfrXglI6hHbCAi6Qlh71xgZCSqj8DpWPKnIfLJ2TV" darkModeSrc="https://invk935vtx.ufs.sh/f/WLuidxolfrXglI6hHbCAi6Qlh71xgZCSqj8DpWPKnIfLJ2TV" width="600" alignment="center"></Image></p>

<Spacer />

<Spacer />`;

    expect(convertToLexical(mdx)).toEqual({
      root: {
        children: [
          {
            children: [
              {
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: "heading 3 center ligng",
                type: "text",
                version: 1,
              },
            ],
            direction: null,
            format: "center",
            indent: 0,
            type: "heading",
            version: 1,
            tag: "h3",
          },
          {
            children: [],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
          {
            children: [
              {
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: "History",
                type: "text",
                version: 1,
              },
            ],
            direction: null,
            format: "",
            indent: 0,
            type: "heading",
            version: 1,
            tag: "h3",
          },
          {
            children: [
              {
                type: "image",
                version: 1,
                altText: "Git history image",
                caption: "Image with caption.",
                height: 478,
                maxWidth: 1024,
                src: "https://invk935vtx.ufs.sh/f/WLuidxolfrXglI6hHbCAi6Qlh71xgZCSqj8DpWPKnIfLJ2TV",
                darkModeSrc: "https://invk935vtx.ufs.sh/f/WLuidxolfrXglI6hHbCAi6Qlh71xgZCSqj8DpWPKnIfLJ2TV",
                width: 600,
                alignment: "center",
              },
            ],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
          {
            children: [],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
          {
            children: [],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
        ],
        direction: null,
        format: "",
        indent: 0,
        type: "root",
        version: 1,
      },
    });
  });

  it("converts flow callout jsx with block children into a callout lexical node", () => {
    const mdx = `<Callout icon="💡" variant="info">
This is a apragraph node

<Spacer />

1. List ndoes

<Spacer />

<Code lang="javascript" value={"console.log(\\"d\\");"} />

### heading

<Spacer />

<p class="text-center indent-0">paragraph with alignmetn</p>

<Spacer />
</Callout>

<Spacer />`;

    expect(convertToLexical(mdx)).toEqual({
      root: {
        children: [
          {
            children: [
              {
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: "This is a apragraph node",
                    type: "text",
                    version: 1,
                  },
                ],
                direction: null,
                format: "",
                indent: 0,
                textFormat: 0,
                textStyle: "",
                type: "paragraph",
                version: 1,
              },
              {
                children: [],
                direction: null,
                format: "",
                indent: 0,
                textFormat: 0,
                textStyle: "",
                type: "paragraph",
                version: 1,
              },
              {
                children: [
                  {
                    checked: false,
                    children: [
                      {
                        detail: 0,
                        format: 0,
                        mode: "normal",
                        style: "",
                        text: "List ndoes",
                        type: "text",
                        version: 1,
                      },
                    ],
                    direction: null,
                    format: "",
                    indent: 0,
                    type: "listitem",
                    value: 1,
                    version: 1,
                  },
                ],
                direction: null,
                format: "",
                indent: 0,
                listType: "number",
                start: 1,
                tag: "ol",
                type: "list",
                version: 1,
              },
              {
                children: [],
                direction: null,
                format: "",
                indent: 0,
                textFormat: 0,
                textStyle: "",
                type: "paragraph",
                version: 1,
              },
              {
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: 'console.log("d");',
                    type: "code-highlight",
                    version: 1,
                  },
                ],
                direction: null,
                format: "start",
                indent: 0,
                language: "javascript",
                theme: "github-dark",
                type: "code",
                version: 1,
              },
              {
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: "heading",
                    type: "text",
                    version: 1,
                  },
                ],
                direction: null,
                format: "",
                indent: 0,
                tag: "h3",
                type: "heading",
                version: 1,
              },
              {
                children: [],
                direction: null,
                format: "",
                indent: 0,
                textFormat: 0,
                textStyle: "",
                type: "paragraph",
                version: 1,
              },
              {
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: "paragraph with alignmetn",
                    type: "text",
                    version: 1,
                  },
                ],
                direction: null,
                format: "center",
                indent: 0,
                textFormat: 0,
                textStyle: "",
                type: "paragraph",
                version: 1,
              },
              {
                children: [],
                direction: null,
                format: "",
                indent: 0,
                textFormat: 0,
                textStyle: "",
                type: "paragraph",
                version: 1,
              },
            ],
            direction: null,
            format: "",
            icon: "💡",
            indent: 0,
            type: "callout-container",
            variant: "info",
            version: 1,
          },
          {
            children: [],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
        ],
        direction: null,
        format: "",
        indent: 0,
        type: "root",
        version: 1,
      },
    });
  });

  it("converts html blockquote text elements into lexical quote nodes", () => {
    const mdx = `<blockquote>dsdsdssd</blockquote>

<Spacer />`;

    expect(convertToLexical(mdx).root.children).toEqual([
      {
        children: [
          {
            detail: 0,
            format: 0,
            mode: "normal",
            style: "",
            text: "dsdsdssd",
            type: "text",
            version: 1,
          },
        ],
        direction: null,
        format: "",
        indent: 0,
        type: "quote",
        version: 1,
      },
      {
        children: [],
        direction: null,
        format: "",
        indent: 0,
        textFormat: 0,
        textStyle: "",
        type: "paragraph",
        version: 1,
      },
    ]);
  });

  it("parses markdown thematic breaks into lexical horizontal rules", () => {
    const mdx = `Before

---

After`;

    expect(convertToLexical(mdx)).toEqual({
      root: {
        children: [
          {
            children: [
              {
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: "Before",
                type: "text",
                version: 1,
              },
            ],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
          {
            type: "horizontalrule",
            version: 1,
          },
          {
            children: [
              {
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: "After",
                type: "text",
                version: 1,
              },
            ],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
        ],
        direction: null,
        format: "",
        indent: 0,
        type: "root",
        version: 1,
      },
    });
  });
});
