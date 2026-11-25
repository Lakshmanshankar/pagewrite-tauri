import type { MdastNode } from "../../types/mdast";
import type { SerializedImageNode } from "../../types/serialized-lexical";
import { createMdxJsxNode } from "./jsx";

export const convertToImageNode = (node: SerializedImageNode, inline = false): MdastNode => {
  const hasCustomImageProps = Boolean(
    node.darkModeSrc || node.height || node.maxWidth || node.width || node.alignment || node.caption,
  );

  if (!hasCustomImageProps) {
    return {
      type: "image",
      url: node.src ?? "",
      alt: node.altText,
      title: node.caption,
    };
  }

  return createMdxJsxNode(
    "Image",
    [],
    {
      altText: node.altText,
      caption: node.caption,
      height: node.height,
      maxWidth: node.maxWidth,
      src: node.src,
      darkModeSrc: node.darkModeSrc,
      width: node.width,
      alignment: node.alignment,
    },
    {},
    inline ? "mdxJsxTextElement" : "mdxJsxFlowElement",
  );
};
