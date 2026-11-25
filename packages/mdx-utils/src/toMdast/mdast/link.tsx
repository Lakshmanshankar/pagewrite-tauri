import type { MdastNode } from "../../types/mdast";
import type { SerializedLinkNode } from "../../types/serialized-lexical";
import type { TextNodeParser } from "./types";

export const convertLinkNode = (node: SerializedLinkNode, processTextNode: TextNodeParser): MdastNode => {
  const children = node.children
    .map((childNode) => processTextNode(childNode))
    .filter((c): c is MdastNode => c !== null);

  return {
    type: "link",
    url: node.url ?? "",
    title: node.title,
    children,
  };
};
