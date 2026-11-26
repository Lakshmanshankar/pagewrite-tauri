import type { SerializedLexicalNode } from "lexical";
import { describe, expect, it } from "vitest";
import { convertToMDAST, convertToMDX } from "./index";
import { createEditorState, createParagraph, createText } from "./test-helpers";

const createTableCell = (children: SerializedLexicalNode[]) =>
  ({
    backgroundColor: null,
    children: [createParagraph(children)],
    colSpan: 1,
    direction: null,
    format: "",
    headerState: 0,
    indent: 0,
    rowSpan: 1,
    type: "tablecell",
    version: 1,
  }) as SerializedLexicalNode;

const createTableRow = (children: SerializedLexicalNode[]) =>
  ({
    children,
    direction: null,
    format: "",
    indent: 0,
    type: "tablerow",
    version: 1,
  }) as SerializedLexicalNode;

const createTable = (children: SerializedLexicalNode[]) =>
  ({
    children,
    direction: null,
    format: "",
    indent: 0,
    type: "table",
    version: 1,
  }) as SerializedLexicalNode;

describe("convertToMDAST tables", () => {
  it("converts lexical table nodes to gfm table mdast", () => {
    const result = convertToMDAST(
      createEditorState([
        createTable([
          createTableRow([createTableCell([createText("Name")]), createTableCell([createText("Role")])]),
          createTableRow([createTableCell([createText("Ada")]), createTableCell([createText("Engineer")])]),
        ]),
      ]),
    );

    expect(result.children[0]).toMatchObject({
      type: "table",
      children: [
        {
          type: "tableRow",
          children: [
            { type: "tableCell", children: [{ type: "text", value: "Name" }] },
            { type: "tableCell", children: [{ type: "text", value: "Role" }] },
          ],
        },
        {
          type: "tableRow",
          children: [
            { type: "tableCell", children: [{ type: "text", value: "Ada" }] },
            { type: "tableCell", children: [{ type: "text", value: "Engineer" }] },
          ],
        },
      ],
    });
  });
});

describe("convertToMDX tables", () => {
  it("serializes lexical table nodes as markdown pipe tables", async () => {
    const result = await convertToMDX(
      createEditorState([
        createTable([
          createTableRow([createTableCell([createText("Name")]), createTableCell([createText("Role")])]),
          createTableRow([createTableCell([createText("Ada")]), createTableCell([createText("Engineer")])]),
        ]),
      ]),
    );

    expect(result).toBe("| Name | Role |\n| --- | --- |\n| Ada | Engineer |");
  });

  it("escapes pipe characters inside table cells", async () => {
    const result = await convertToMDX(
      createEditorState([
        createTable([
          createTableRow([createTableCell([createText("Name")]), createTableCell([createText("Formula")])]),
          createTableRow([createTableCell([createText("A")]), createTableCell([createText("x | y")])]),
        ]),
      ]),
    );

    expect(result).toBe("| Name | Formula |\n| --- | --- |\n| A | x \\| y |");
  });

  it("serializes table with colWidths as an HTML comment preceding the table", async () => {
    const tableWithWidths = {
      ...createTable([
        createTableRow([
          createTableCell([createText("Name")]),
          createTableCell([createText("Description")]),
          createTableCell([createText("Qty")]),
        ]),
        createTableRow([
          createTableCell([createText("a")]),
          createTableCell([createText("b")]),
          createTableCell([createText("1")]),
        ]),
      ]),
      colWidths: [120, 240, 120],
    };

    const result = await convertToMDX(createEditorState([tableWithWidths]));
    expect(result).toBe(
      "<!-- col-widths: 120,240,120 -->\n\n| Name | Description | Qty |\n| --- | --- | --- |\n| a | b | 1 |",
    );
  });
});
