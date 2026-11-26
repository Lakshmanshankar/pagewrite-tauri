import { describe, expect, it } from "vitest";
import { convertToFolderListNode } from "./mdast/folder-list";
import type { SerializedFolderListNode } from "../types/serialized-lexical";

describe("FolderList to MDAST conversion", () => {
  it("converts a node with folderId, schemaId, fieldId and values to mdxJsxFlowElement", () => {
    const serializedNode: SerializedFolderListNode = {
      type: "folder-list",
      version: 1,
      folderId: "folder-123",
      schemaId: "schema-abc",
      fieldId: "tags",
      values: ["news", "tech"],
    };

    const mdastNode = convertToFolderListNode(serializedNode);

    expect(mdastNode).toEqual({
      type: "mdxJsxFlowElement",
      name: "FolderList",
      attributes: [
        {
          type: "mdxJsxAttribute",
          name: "folderId",
          value: "folder-123",
        },
        {
          type: "mdxJsxAttribute",
          name: "schemaId",
          value: "schema-abc",
        },
        {
          type: "mdxJsxAttribute",
          name: "fieldId",
          value: "tags",
        },
        {
          type: "mdxJsxAttribute",
          name: "values",
          value: "news,tech",
        },
      ],
      children: [],
    });
  });

  it("converts a node without schemaId or fieldId", () => {
    const serializedNode: SerializedFolderListNode = {
      type: "folder-list",
      version: 1,
      values: [],
    };

    const mdastNode = convertToFolderListNode(serializedNode);

    expect(mdastNode).toEqual({
      type: "mdxJsxFlowElement",
      name: "FolderList",
      attributes: [],
      children: [],
    });
  });
});
