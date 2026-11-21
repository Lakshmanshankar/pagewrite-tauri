import {
  $applyNodeReplacement,
  DecoratorNode,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  type EditorConfig,
  type LexicalNode,
  type LexicalUpdateJSON,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from "lexical";
import type { JSX } from "react";

import { ImageDecorator } from "./image-decorator";

export interface ImagePayload {
  src: string;
  darkModeSrc: string;
  altText: string;
  maxWidth?: number;
  width?: number;
  height?: number;
  caption?: string;
  captionsEnabled?: boolean;
  alignment?: Alignment;
  key?: NodeKey;
}

export type Alignment = "left" | "center" | "right";

export type SerializedImageNode = Spread<
  {
    src: string;
    darkModeSrc?: string;
    altText: string;
    maxWidth: number;
    width?: number;
    height?: number;
    caption: string;
    alignment: Alignment;
  },
  SerializedLexicalNode
>;

export const IMAGE_NODE_TYPE = "image";

function $convertImageElement(domNode: Node): null | DOMConversionOutput {
  const img = domNode as HTMLImageElement;
  if (img.src.startsWith("file:///")) return null;

  const { alt: altText, src, width, height } = img;

  const node = $createImageNode({
    altText,
    height,
    src,
    width,
    darkModeSrc: src,
  });

  return { node };
}

export class ImageNode extends DecoratorNode<JSX.Element> {
  __src: string;
  __darkModeSrc: string;
  __altText: string;
  __width: "inherit" | number;
  __maxWidth: number;
  __height: "inherit" | number;
  __caption: string;
  __captionsEnabled: boolean;
  __alignment: Alignment;

  static getType(): string {
    return IMAGE_NODE_TYPE;
  }

  static clone(node: ImageNode): ImageNode {
    return new ImageNode(
      node.__src,
      node.__darkModeSrc,
      node.__altText,
      node.__maxWidth,
      node.__width,
      node.__height,
      node.__caption,
      node.__captionsEnabled,
      node.__alignment,
      node.__key,
    );
  }

  static importJSON(serializedNode: SerializedImageNode): ImageNode {
    const { altText, height, width, maxWidth, src, darkModeSrc, caption, alignment } = serializedNode;

    return $createImageNode({
      src,
      darkModeSrc: darkModeSrc || src,
      altText,
      width,
      maxWidth,
      height,
      caption,
      alignment,
    }).updateFromJSON(serializedNode);
  }

  updateFromJSON(serializedNode: LexicalUpdateJSON<SerializedImageNode>): this {
    return super.updateFromJSON(serializedNode);
  }

  static importDOM(): DOMConversionMap | null {
    return {
      img: () => ({
        conversion: $convertImageElement,
        priority: 0,
      }),
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement("img");
    element.setAttribute("src", this.__src);
    element.setAttribute("dark-mode-src", this.__darkModeSrc);
    element.setAttribute("data-caption", this.__caption);
    element.setAttribute("alt", this.__altText);
    element.setAttribute("width", this.__width.toString());
    element.setAttribute("height", this.__height.toString());
    element.setAttribute("data-alignment", this.__alignment);
    element.setAttribute("data-lexical-image", "true");
    element.style.maxWidth = `${this.__maxWidth}px`;
    return { element };
  }

  constructor(
    src: string,
    darkModeSrc: string,
    altText: string,
    maxWidth?: number,
    width?: "inherit" | number,
    height?: "inherit" | number,
    caption?: string,
    captionsEnabled?: boolean,
    alignment?: Alignment,
    key?: NodeKey,
  ) {
    super(key);
    this.__src = src;
    this.__darkModeSrc = darkModeSrc || src;
    this.__altText = altText;
    this.__maxWidth = maxWidth ?? 720;
    this.__width = width || "inherit";
    this.__height = height || "inherit";
    this.__caption = caption || "";
    this.__captionsEnabled = captionsEnabled || captionsEnabled === undefined;
    this.__alignment = alignment || "center";
  }

  exportJSON(): SerializedImageNode {
    return {
      ...super.exportJSON(),
      type: IMAGE_NODE_TYPE,
      altText: this.__altText,
      caption: this.__caption,
      height: this.__height === "inherit" ? 0 : this.__height,
      maxWidth: this.__maxWidth,
      src: this.getSrc(),
      darkModeSrc: this.getDarkModeSrc(),
      width: this.__width === "inherit" ? 0 : this.__width,
      alignment: this.__alignment,
    };
  }

  createDOM(config: EditorConfig): HTMLElement {
    const span = document.createElement("span");
    const className = config.theme.image;
    span.setAttribute("data-lexical-image-wrapper", "true");
    span.setAttribute("data-lexical-decorator", "true");
    span.setAttribute("contenteditable", "false");
    span.setAttribute("draggable", "false");
    if (className) span.className = className;
    span.classList.add("editor-image");
    span.style.display = "block";
    span.style.lineHeight = "normal";
    return span;
  }

  updateDOM(): false {
    return false;
  }

  isFocusable(): boolean {
    return false;
  }

  isKeyboardSelectable(): boolean {
    return true;
  }

  getSrc(): string {
    return this.__src;
  }

  getDarkModeSrc(): string {
    return this.__darkModeSrc;
  }

  getAltText(): string {
    return this.__altText;
  }

  getCaption(): string {
    return this.__caption;
  }

  getMaxWidth(): number {
    return this.__maxWidth;
  }

  getWidth(): "inherit" | number {
    return this.__width;
  }

  getHeight(): "inherit" | number {
    return this.__height;
  }

  getAlignment(): Alignment {
    return this.__alignment;
  }

  updateImageProperties(updates: {
    src?: string;
    darkModeSrc?: string;
    altText?: string;
    caption?: string;
    width?: "inherit" | number;
    height?: "inherit" | number;
    alignment?: Alignment;
    maxWidth?: number;
  }): void {
    const writable = this.getWritable();
    if (updates.src !== undefined) writable.__src = updates.src;
    if (updates.darkModeSrc !== undefined) writable.__darkModeSrc = updates.darkModeSrc;
    if (updates.altText !== undefined) writable.__altText = updates.altText;
    if (updates.caption !== undefined) writable.__caption = updates.caption;
    if (updates.width !== undefined) writable.__width = updates.width;
    if (updates.height !== undefined) writable.__height = updates.height;
    if (updates.alignment !== undefined) writable.__alignment = updates.alignment;
    if (updates.maxWidth !== undefined) writable.__maxWidth = updates.maxWidth;
  }

  decorate(): JSX.Element {
    return (
      <ImageDecorator
        src={this.__src}
        altText={this.__altText}
        maxWidth={this.__maxWidth}
        width={this.__width}
        height={this.__height}
        caption={this.__caption}
        captionsEnabled={this.__captionsEnabled}
        nodeKey={this.getKey()}
        alignment={this.__alignment}
      />
    );
  }
}

export function $createImageNode({
  altText,
  darkModeSrc,
  height,
  maxWidth = 720,
  captionsEnabled,
  src,
  width,
  caption,
  alignment,
  key,
}: ImagePayload): ImageNode {
  return $applyNodeReplacement(
    new ImageNode(src, darkModeSrc || src, altText, maxWidth, width, height, caption, captionsEnabled, alignment, key),
  );
}

export function $isImageNode(node: LexicalNode | null | undefined): node is ImageNode {
  if (!node) return false;
  return node instanceof ImageNode || node.getType() === IMAGE_NODE_TYPE || node.constructor.name === "ImageNode";
}
