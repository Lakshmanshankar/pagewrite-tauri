import type { SerializedImageNode } from "../../types/serialized-lexical";

export const createImageNode = (attributes: Record<string, string>): SerializedImageNode => {
  return {
    type: "image",
    version: 1,
    altText: attributes.altText || attributes.alt || "",
    caption: attributes.caption || "",
    height: attributes.height ? Number(attributes.height) || 0 : 0,
    maxWidth: attributes.maxWidth ? Number(attributes.maxWidth) || 0 : 0,
    src: attributes.src || "",
    darkModeSrc: attributes.darkModeSrc || "",
    width: attributes.width ? Number(attributes.width) || 0 : 0,
    alignment: attributes.alignment || "left",
  } as SerializedImageNode;
};
