import type { SerializedFolderListNode } from "../../types/serialized-lexical";
import type { MdastNode } from "../../types/mdast";

export const convertToFolderListNode = (node: SerializedFolderListNode): MdastNode => {
  const attributes = [];

  if (node.folderId) {
    attributes.push({
      type: "mdxJsxAttribute" as const,
      name: "folderId",
      value: node.folderId,
    });
  }

  if (node.schemaId) {
    attributes.push({
      type: "mdxJsxAttribute" as const,
      name: "schemaId",
      value: node.schemaId,
    });
  }

  if (node.fieldId) {
    attributes.push({
      type: "mdxJsxAttribute" as const,
      name: "fieldId",
      value: node.fieldId,
    });
  }

  if (node.values && node.values.length > 0) {
    attributes.push({
      type: "mdxJsxAttribute" as const,
      name: "values",
      value: node.values.join(","),
    });
  }

  return {
    type: "mdxJsxFlowElement",
    name: "FolderList",
    attributes,
    children: [],
  };
};
