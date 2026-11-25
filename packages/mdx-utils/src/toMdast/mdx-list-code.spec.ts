import type { SerializedLexicalNode } from "lexical";
import { describe, expect, it } from "vitest";
import { convertToMDX } from "./index";
import { createEditorState, createList, createListItem, createParagraph, createText } from "./test-helpers";

describe("convertToMDX lists", () => {
  it("serializes nested ordered lists as markdown", async () => {
    const result = await convertToMDX(
      createEditorState([
        createList([
          createListItem([createText("List A")], { value: 1 }),
          createListItem([createText("Second Item")], { value: 2 }),
          createListItem(
            [
              createText("Maharashtra - "),
              createText("Finance capital", 1),
              createText(", "),
              createText("stock exchanges", 1),
              createList([createListItem([createText("Nested Item")], { indent: 1, value: 1 })]),
            ],
            { value: 3 },
          ),
          createListItem([createText("ddd")], { value: 4 }),
        ]),
      ]),
    );

    expect(result).toBe(
      "1. List A\n2. Second Item\n3. Maharashtra - **Finance capital**, **stock exchanges**\n   1. Nested Item\n4. ddd",
    );
  });

  it("serializes checked lists as markdown task lists", async () => {
    const result = await convertToMDX(
      createEditorState([
        createList(
          [
            createListItem([createText("California")], { checked: true }),
            createListItem([createText("Texas")], { checked: false }),
            createListItem(
              [
                createText("New York"),
                createList(
                  [
                    createListItem([createText("NYC")], { checked: true }),
                    createListItem([createText("Buffalo")], { checked: false }),
                  ],
                  { listType: "check", tag: "ul" },
                ),
              ],
              { checked: true },
            ),
          ],
          { listType: "check", tag: "ul" },
        ),
      ]),
    );

    expect(result).toBe("- [x] California\n- [ ] Texas\n- [x] New York\n   - [x] NYC\n   - [ ] Buffalo");
  });
});

describe("convertToMDX code", () => {
  it("serializes lexical code nodes as rendered code blocks", async () => {
    const result = await convertToMDX(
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

    expect(result).toBe(
      `\`\`\`plaintext\nmaster -> ..c..c.. (feature A)\nmaster -> ..c..c.. (feature A) -> ..c..c.. (feature B)\n\`\`\``,
    );
  });

  it("increases the outer fence length when the code contains consecutive backticks", async () => {
    const result = await convertToMDX(
      createEditorState([
        {
          children: [
            {
              detail: 0,
              format: 0,
              mode: "normal",
              style: "",
              text: 'Here is an example:\n\n```js\nconsole.log("nested");\n```\n',
              type: "code-highlight",
              version: 1,
            },
          ],
          direction: null,
          format: "start",
          indent: 0,
          type: "code",
          version: 1,
          language: "markdown",
          theme: "github-dark",
        } as SerializedLexicalNode,
      ]),
    );

    expect(result).toBe(
      `\`\`\`\`markdown\nHere is an example:\n\n\`\`\`js\nconsole.log("nested");\n\`\`\`\n\n\`\`\`\``,
    );
  });

  it("serializes lexical mermaid code nodes as mermaid fenced code blocks", async () => {
    const result = await convertToMDX(
      createEditorState([
        {
          children: [
            {
              detail: 0,
              format: 0,
              mode: "normal",
              style: "",
              text: "graph TD",
              type: "code-highlight",
              version: 1,
            },
            { type: "linebreak", version: 1 },
            {
              detail: 0,
              format: 0,
              mode: "normal",
              style: "",
              text: "  A[Client] --> B[Server]",
              type: "code-highlight",
              version: 1,
            },
          ],
          direction: null,
          format: "start",
          indent: 0,
          type: "code",
          version: 1,
          language: "mermaid",
          renderMermaid: true,
          theme: "github-dark",
        } as SerializedLexicalNode,
      ]),
    );

    expect(result).toBe("```mermaid\ngraph TD\n  A[Client] --> B[Server]\n```");
  });
});

describe("convertToMDX thematic breaks", () => {
  it("serializes lexical horizontal rules as markdown thematic breaks", async () => {
    const result = await convertToMDX(
      createEditorState([{ type: "horizontalrule", version: 1 } as SerializedLexicalNode]),
    );

    expect(result).toBe("---");
  });
});

describe("convertToMDX flow elements", () => {
  it("serializes jsx flow elements with block children using block spacing", async () => {
    const result = await convertToMDX(
      createEditorState([
        {
          children: [
            createParagraph([createText("sddsdsd")]),
            createParagraph([]),
            createList([
              createListItem([createText("dssd")], { checked: false, value: 1 }),
              createListItem([createText("dsds")], { checked: false, value: 2 }),
            ]),
            createParagraph([]),
          ],
          direction: null,
          format: "",
          icon: "💡",
          indent: 0,
          type: "callout-container",
          variant: "info",
          version: 1,
        } as SerializedLexicalNode,
        createParagraph([]),
      ]),
    );

    expect(result).toBe(`<Callout icon="💡" variant="info">
sddsdsd

<Spacer />

1. dssd
2. dsds

<Spacer />
</Callout>

<Spacer />`);
  });
});
