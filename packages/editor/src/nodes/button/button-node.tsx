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
import { ButtonDecorator } from "./button-decorator";

export type ButtonVariant = "default" | "primary" | "cta" | "secondary" | "outline" | "ghost" | "destructive" | "link";

export type SerializedButtonNode = Spread<
  {
    url: string;
    text: string;
    variant?: ButtonVariant;
    target?: "_blank" | "_self";
  },
  SerializedLexicalNode
>;

export const BUTTON_NODE_TYPE = "button";

function $convertButtonElement(domNode: Node): null | DOMConversionOutput {
  const element = domNode as HTMLElement;
  const url = element.getAttribute("href") || element.getAttribute("data-url") || "";
  const text = element.textContent || "Button";
  const variant = (element.getAttribute("data-variant") as ButtonVariant) || "default";
  const target = (element.getAttribute("target") as "_blank" | "_self") || "_self";
  const node = $createButtonNode({ url, text, variant, target });
  return { node };
}

export class ButtonNode extends DecoratorNode<JSX.Element> {
  __url: string;
  __text: string;
  __variant: ButtonVariant;
  __target: "_blank" | "_self";

  static getType(): string {
    return BUTTON_NODE_TYPE;
  }

  static clone(node: ButtonNode): ButtonNode {
    return new ButtonNode(node.__url, node.__text, node.__variant, node.__target, node.__key);
  }

  static importJSON(serializedNode: SerializedButtonNode): ButtonNode {
    return $createButtonNode({
      url: serializedNode.url,
      text: serializedNode.text,
      variant: serializedNode.variant,
      target: serializedNode.target,
    });
  }

  updateFromJSON(serializedNode: LexicalUpdateJSON<SerializedButtonNode>): this {
    const node = super.updateFromJSON(serializedNode);
    node.__url = serializedNode.url ?? "";
    node.__text = serializedNode.text ?? "Button";
    node.__variant = (serializedNode.variant as ButtonVariant) ?? "default";
    node.__target = (serializedNode.target as "_blank" | "_self") ?? "_self";
    return node;
  }

  static importDOM(): DOMConversionMap | null {
    return {
      a: (node: Node) => {
        const element = node as HTMLElement;
        if (element.hasAttribute("data-lexical-button")) {
          return {
            conversion: $convertButtonElement,
            priority: 2,
          };
        }
        return null;
      },
      button: (node: Node) => {
        const element = node as HTMLElement;
        if (element.hasAttribute("data-lexical-button")) {
          return {
            conversion: $convertButtonElement,
            priority: 2,
          };
        }
        return null;
      },
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement("a");
    element.setAttribute("href", this.__url);
    element.setAttribute("data-lexical-button", "true");
    if (this.__variant) {
      element.setAttribute("data-variant", this.__variant);
    }
    if (this.__target && this.__target !== "_self") {
      element.setAttribute("target", this.__target);
      element.setAttribute("rel", "noopener noreferrer");
    }
    element.textContent = this.__text;
    return { element };
  }

  constructor(
    url = "",
    text = "Button",
    variant: ButtonVariant = "default",
    target: "_blank" | "_self" = "_self",
    key?: NodeKey,
  ) {
    super(key);
    this.__url = url;
    this.__text = text;
    this.__variant = variant;
    this.__target = target;
  }

  isInline(): true {
    return true;
  }

  isKeyboardSelectable(): boolean {
    return true;
  }

  exportJSON(): SerializedButtonNode {
    return {
      ...super.exportJSON(),
      type: BUTTON_NODE_TYPE,
      version: 1,
      url: this.__url,
      text: this.__text,
      variant: this.__variant,
      target: this.__target,
    };
  }

  createDOM(_config: EditorConfig): HTMLElement {
    const span = document.createElement("span");
    span.style.display = "inline-block";
    span.style.verticalAlign = "middle";
    span.setAttribute("data-lexical-button", "true");
    span.setAttribute("data-lexical-decorator", "true");
    span.setAttribute("contenteditable", "false");
    return span;
  }

  updateDOM(): false {
    return false;
  }

  getURL(): string {
    return this.__url;
  }

  setURL(url: string): void {
    const writable = this.getWritable();
    writable.__url = url;
  }

  getText(): string {
    return this.__text;
  }

  setText(text: string): void {
    const writable = this.getWritable();
    writable.__text = text;
  }

  getVariant(): ButtonVariant {
    return this.__variant;
  }

  setVariant(variant: ButtonVariant): void {
    const writable = this.getWritable();
    writable.__variant = variant;
  }

  getTarget(): "_blank" | "_self" {
    return this.__target;
  }

  setTarget(target: "_blank" | "_self"): void {
    const writable = this.getWritable();
    writable.__target = target;
  }

  decorate(): JSX.Element {
    return (
      <ButtonDecorator
        nodeKey={this.getKey()}
        url={this.__url}
        text={this.__text}
        variant={this.__variant}
        target={this.__target}
      />
    );
  }
}

export function $createButtonNode(payload: {
  url?: string;
  text?: string;
  variant?: ButtonVariant;
  target?: "_blank" | "_self";
}): ButtonNode {
  return $applyNodeReplacement(
    new ButtonNode(
      payload.url ?? "",
      payload.text ?? "Button",
      payload.variant ?? "default",
      payload.target ?? "_self",
    ),
  );
}

export function $isButtonNode(node: LexicalNode | null | undefined): node is ButtonNode {
  return node instanceof ButtonNode;
}
