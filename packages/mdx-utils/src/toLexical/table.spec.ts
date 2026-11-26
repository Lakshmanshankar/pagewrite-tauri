import type { SerializedEditorState } from "lexical";
import { describe, expect, it } from "vitest";
import { convertToMDX } from "../toMdast";
import type { SerializedTableNode } from "../types/serialized-lexical";
import { convertToLexical, normalizeTableWidthComments } from "./index";

describe("convertToLexical tables", () => {
  it("parses markdown pipe tables into lexical table nodes", () => {
    const mdx = `| Name | Role |
| --- | --- |
| Ada | Engineer |`;

    expect(convertToLexical(mdx)).toEqual({
      root: {
        children: [
          {
            children: [
              {
                children: [
                  expect.objectContaining({
                    children: [
                      expect.objectContaining({ children: [expect.objectContaining({ text: "Name", type: "text" })] }),
                    ],
                    headerState: 1,
                    type: "tablecell",
                  }),
                  expect.objectContaining({
                    children: [
                      expect.objectContaining({ children: [expect.objectContaining({ text: "Role", type: "text" })] }),
                    ],
                    headerState: 1,
                    type: "tablecell",
                  }),
                ],
                direction: null,
                format: "",
                indent: 0,
                type: "tablerow",
                version: 1,
              },
              {
                children: [
                  expect.objectContaining({
                    children: [
                      expect.objectContaining({ children: [expect.objectContaining({ text: "Ada", type: "text" })] }),
                    ],
                    headerState: 0,
                    type: "tablecell",
                  }),
                  expect.objectContaining({
                    children: [
                      expect.objectContaining({
                        children: [expect.objectContaining({ text: "Engineer", type: "text" })],
                      }),
                    ],
                    headerState: 0,
                    type: "tablecell",
                  }),
                ],
                direction: null,
                format: "",
                indent: 0,
                type: "tablerow",
                version: 1,
              },
            ],
            direction: null,
            format: "",
            indent: 0,
            type: "table",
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

  it("parses table with col-widths comment into serialized table with colWidths", () => {
    const mdx = `<!-- col-widths: 120,240,120 -->

| Name | Description | Qty |
| --- | --- | --- |
| a | b | 1 |`;

    const result = convertToLexical(mdx);
    const table = result.root.children[0] as SerializedTableNode;
    expect(table.type).toBe("table");
    expect(table.colWidths).toEqual([120, 240, 120]);
  });

  it("handles round trip of table with colWidths", async () => {
    const initialMdx = `<!-- col-widths: 120,240,120 -->

| Name | Description | Qty |
| --- | --- | --- |
| a | b | 1 |`;

    const lexical = convertToLexical(initialMdx);
    const roundTripMdx = await convertToMDX(lexical as unknown as SerializedEditorState);
    expect(roundTripMdx).toBe(initialMdx);
  });

  it("does not corrupt code blocks containing ~~~ and literal col-widths comments", () => {
    const mdx = "```markdown\n~~~\n<!-- col-widths: 120,240,120 -->\n~~~\n```";
    const clean = normalizeTableWidthComments(mdx);

    expect(clean).toBe(mdx);
  });

  it("does not corrupt code blocks with tildes containing backticks and col-widths comments", () => {
    const mdx = "~~~markdown\n```\n<!-- col-widths: 120,240,120 -->\n```\n~~~";
    const clean = normalizeTableWidthComments(mdx);

    expect(clean).toBe(mdx);
  });

  it("does not corrupt code blocks with 4 backticks containing 3 backticks and col-widths comments", () => {
    const mdx = "````markdown\n```\n<!-- col-widths: 120,240,120 -->\n```\n````";
    const clean = normalizeTableWidthComments(mdx);

    expect(clean).toBe(mdx);
  });

  it("fast-paths markdown when col-widths is not present", () => {
    const mdx = "# Just a header\n\nSome text without tables.";
    const clean = normalizeTableWidthComments(mdx);

    expect(clean).toBe(mdx);
  });

  it("handles multiple tables separated by blank lines and inside containers", () => {
    const mdx = `<!-- col-widths: 100,200 -->

| A | B |
| --- | --- |
| 1 | 2 |

| C | D |
| --- | --- |
| 3 | 4 |

<Callout>
<!-- col-widths: 300,400 -->

| E | F |
| --- | --- |
| 5 | 6 |
</Callout>`;

    const result = convertToLexical(mdx);
    const table1 = result.root.children[0] as SerializedTableNode;
    expect(table1.type).toBe("table");
    expect(table1.colWidths).toEqual([100, 200]);

    const table2 = result.root.children[1] as SerializedTableNode;
    expect(table2.type).toBe("table");
    expect(table2.colWidths).toBeUndefined();

    const callout = result.root.children[2] as unknown as { children: SerializedTableNode[] };
    expect(callout.children[0]?.type).toBe("table");
    expect(callout.children[0]?.colWidths).toEqual([300, 400]);
  });
});
