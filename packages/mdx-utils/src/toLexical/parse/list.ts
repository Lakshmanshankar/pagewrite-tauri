import type { SerializedLexicalNode } from "lexical";
import type { MDASTListItemNode, MDASTListNode, MdastNode } from "../../types/mdast";
import type { SerializedListItemNode, SerializedListNode } from "../../types/serialized-lexical";

const createListItemChildren = (
  children: MdastNode[],
  walkBlockChildren: (children: MdastNode[]) => SerializedLexicalNode[],
  walkInlineChildren: (children: MdastNode[]) => SerializedLexicalNode[],
) => {
  return children.flatMap((child) => {
    if (child.type === "paragraph") {
      return walkInlineChildren(child.children);
    }

    if (child.type === "list") {
      return walkBlockChildren([child]);
    }

    return [];
  });
};

export const createListItemNode = (
  node: MDASTListItemNode,
  walkBlockChildren: (children: MdastNode[]) => SerializedLexicalNode[],
  walkInlineChildren: (children: MdastNode[]) => SerializedLexicalNode[],
  childNodes: MdastNode[] = node.children,
): SerializedListItemNode => {
  const checked = Boolean(node.checked);
  const value = node.value ?? 1;
  const children = createListItemChildren(childNodes, walkBlockChildren, walkInlineChildren);

  return {
    checked,
    children,
    direction: null,
    format: node.format ?? "",
    indent: node.indent ?? 0,
    type: "listitem",
    value,
    version: 1,
  } as SerializedListItemNode;
};

export const createListNode = (
  node: MDASTListNode,
  walkBlockChildren: (children: MdastNode[]) => SerializedLexicalNode[],
  walkInlineChildren: (children: MdastNode[]) => SerializedLexicalNode[],
): SerializedListNode => {
  const ordered = node.ordered;
  const start = node.start ?? 1;
  const isCheckList = !ordered && node.children.some((child) => child.type === "listItem" && child.checked !== null);
  const listType = ordered ? "number" : isCheckList ? "check" : "bullet";
  const tag = ordered ? "ol" : "ul";
  const listChildren = node.children.filter((child): child is MDASTListItemNode => child.type === "listItem");

  return {
    children: listChildren.flatMap((child, index) => {
      const explicitValue = child.value;
      const currentValue = ordered ? start + index : 1;
      const nextValue = ordered ? start + index + 1 : currentValue;
      const primaryChildren = child.children.slice(0, 1);
      const overflowChildren = child.children.slice(1);
      const listItem = createListItemNode(child, walkBlockChildren, walkInlineChildren, primaryChildren);

      if (ordered) {
        listItem.value = explicitValue ?? currentValue;
      } else if (explicitValue !== undefined) {
        listItem.value = explicitValue;
      }

      if (overflowChildren.length === 0) {
        return [listItem];
      }

      const overflowListItem = createListItemNode(child, walkBlockChildren, walkInlineChildren, overflowChildren);

      if (ordered) {
        overflowListItem.value = nextValue;
      } else if (explicitValue !== undefined) {
        overflowListItem.value = explicitValue;
      }

      return [listItem, overflowListItem];
    }),
    direction: null,
    format: "",
    indent: 0,
    listType,
    start,
    tag,
    type: "list",
    version: 1,
  } as SerializedListNode;
};
