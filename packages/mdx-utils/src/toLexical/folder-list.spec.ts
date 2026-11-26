import { describe, expect, it } from "vitest";
import { convertToLexical } from "./index";

describe("MDX to Lexical FolderList conversion", () => {
  it("parses FolderList component with folderId, schemaId, fieldId and values", () => {
    const mdx = `<FolderList folderId="folder-123" schemaId="schema-abc" fieldId="tags" values="news,tech" />`;

    const result = convertToLexical(mdx);

    expect(result.root.children).toEqual([
      {
        type: "folder-list",
        version: 1,
        folderId: "folder-123",
        schemaId: "schema-abc",
        fieldId: "tags",
        values: ["news", "tech"],
      },
    ]);
  });

  it("parses FolderList component with only folderId", () => {
    const mdx = `<FolderList folderId="folder-123" />`;

    const result = convertToLexical(mdx);

    expect(result.root.children).toEqual([
      {
        type: "folder-list",
        version: 1,
        folderId: "folder-123",
        schemaId: undefined,
        fieldId: undefined,
        values: [],
      },
    ]);
  });
});
