import {
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  type EditorConfig,
  ElementNode,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
  type Spread,
} from "lexical";
import { ensureElementPopoverTrigger } from "../element-popover-trigger";

export type LayoutTemplate = "1fr 1fr" | "1fr 3fr" | "1fr 1fr 1fr" | "1fr 2fr 1fr" | "1fr 1fr 1fr 1fr";

export type SerializedColumnContainerNode = Spread<
  {
    layout: LayoutTemplate;
  },
  SerializedElementNode
>;

export class ColumnContainerNode extends ElementNode {
  __layout: LayoutTemplate;

  constructor(layout: LayoutTemplate, key?: NodeKey) {
    super(key);
    this.__layout = layout;
  }

  static getType(): string {
    return "column-container";
  }

  static clone(node: ColumnContainerNode): ColumnContainerNode {
    return new ColumnContainerNode(node.__layout, node.__key);
  }

  getLayout(): LayoutTemplate {
    return this.getLatest().__layout;
  }

  setLayout(layout: LayoutTemplate): this {
    const writable = this.getWritable();
    writable.__layout = layout;
    return writable;
  }

  createDOM(_config: EditorConfig): HTMLElement {
    const dom = document.createElement("div");
    dom.style.gridTemplateColumns = this.__layout;
    dom.classList.add("editor-column-container");

    // Add a class or attribute for styling purposes
    dom.setAttribute("data-lexical-column-container", "true");

    ensureElementPopoverTrigger(dom, {
      nodeType: this.getType(),
      ariaLabel: "Open column controls",
    });

    return dom;
  }

  updateDOM(prevNode: ColumnContainerNode, dom: HTMLElement): boolean {
    if (prevNode.__layout !== this.__layout) {
      dom.style.gridTemplateColumns = this.__layout;
    }
    return false;
  }

  static importDOM(): DOMConversionMap | null {
    return {
      div: (domNode: HTMLElement) => {
        if (!domNode.hasAttribute("data-lexical-column-container")) {
          return null;
        }
        return {
          conversion: convertColumnContainerElement,
          priority: 2,
        };
      },
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement("div");
    element.classList.add("editor-column-container");
    element.style.gridTemplateColumns = this.getLayout();
    element.setAttribute("data-lexical-column-container", "true");
    return { element };
  }

  static importJSON(serializedNode: SerializedColumnContainerNode): ColumnContainerNode {
    return $createColumnContainerNode(serializedNode.layout);
  }

  exportJSON(): SerializedColumnContainerNode {
    return {
      ...super.exportJSON(),
      layout: this.getLayout(),
      type: "column-container",
      version: 1,
    };
  }
}

function convertColumnContainerElement(domNode: HTMLElement): DOMConversionOutput | null {
  const layout = domNode.style.gridTemplateColumns as LayoutTemplate;
  return { node: $createColumnContainerNode(layout || "1fr 1fr") };
}

export function $createColumnContainerNode(layout: LayoutTemplate): ColumnContainerNode {
  return new ColumnContainerNode(layout);
}

export function $isColumnContainerNode(node: LexicalNode | null | undefined): node is ColumnContainerNode {
  return node instanceof ColumnContainerNode;
}
