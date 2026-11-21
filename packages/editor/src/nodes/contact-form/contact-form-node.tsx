import {
  $applyNodeReplacement,
  DecoratorNode,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  type EditorConfig,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from "lexical";
import type { JSX } from "react";
import { ContactFormDecorator } from "./contact-form-decorator";

export type ContactLinksConfig = {
  visibleLinks: string[];
};

export type SerializedContactFormNode = Spread<ContactLinksConfig, SerializedLexicalNode>;

export const CONTACT_FORM_NODE_TYPE = "contact-form";

function $convertContactFormElement(domNode: Node): null | DOMConversionOutput {
  const div = domNode as HTMLDivElement;
  const visibleLinks = div.getAttribute("data-visible-links")?.split(",") || [];
  const node = $createContactFormNode({
    visibleLinks,
  });

  return { node };
}

export class ContactFormNode extends DecoratorNode<JSX.Element> {
  __visibleLinks: string[];

  static getType(): string {
    return CONTACT_FORM_NODE_TYPE;
  }

  static clone(node: ContactFormNode): ContactFormNode {
    return new ContactFormNode(node.__visibleLinks, node.__key);
  }

  static importJSON(serializedNode: SerializedContactFormNode): ContactFormNode {
    return $createContactFormNode({
      visibleLinks: serializedNode.visibleLinks || [],
    });
  }

  exportJSON(): SerializedContactFormNode {
    return {
      ...super.exportJSON(),
      type: CONTACT_FORM_NODE_TYPE,
      visibleLinks: this.__visibleLinks,
      version: 1,
    };
  }

  static importDOM(): DOMConversionMap | null {
    return {
      div: (domNode: Node) => {
        if ((domNode as HTMLElement).hasAttribute("data-lexical-contact-form")) {
          return {
            conversion: $convertContactFormElement,
            priority: 2,
          };
        }
        return null;
      },
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement("div");
    element.setAttribute("data-lexical-contact-form", "true");

    if (this.__visibleLinks.length > 0) {
      element.setAttribute("data-visible-links", this.__visibleLinks.join(","));
    }

    return { element };
  }

  constructor(visibleLinks: string[] = [], key?: NodeKey) {
    super(key);
    this.__visibleLinks = visibleLinks;
  }

  createDOM(config: EditorConfig): HTMLElement {
    const div = document.createElement("div");
    const className = config.theme.contactForm || "editor-contact-form";
    div.setAttribute("data-lexical-decorator", "true");
    div.setAttribute("contenteditable", "false");
    div.className = className;
    return div;
  }

  updateDOM(): false {
    return false;
  }

  isFocusable(): boolean {
    return true;
  }

  isKeyboardSelectable(): boolean {
    return true;
  }

  isInline(): boolean {
    return false;
  }

  getVisibleLinks(): string[] {
    return this.__visibleLinks;
  }

  updateVisibleLinks(links: string[]): void {
    const writable = this.getWritable();
    writable.__visibleLinks = links;
  }

  decorate(): JSX.Element {
    return <ContactFormDecorator visibleLinks={this.__visibleLinks} nodeKey={this.getKey()} />;
  }
}

export function $createContactFormNode(config: ContactLinksConfig = { visibleLinks: [] }): ContactFormNode {
  return $applyNodeReplacement(new ContactFormNode(config.visibleLinks));
}

export function $isContactFormNode(node: LexicalNode | null | undefined): node is ContactFormNode {
  return node instanceof ContactFormNode;
}

export { ALL_PLATFORMS, PLATFORM_ICONS } from "./contact-form-decorator";
