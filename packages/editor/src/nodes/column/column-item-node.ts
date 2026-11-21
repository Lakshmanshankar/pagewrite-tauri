import {
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  type EditorConfig,
  ElementNode,
  type LexicalNode,
  type SerializedElementNode,
} from "lexical";
import { $deleteContainerNode } from "../../utils/container-keyboard";
import { $isColumnContainerNode } from "./column-container-node";

export type SerializedColumnItemNode = SerializedElementNode;

export class ColumnItemNode extends ElementNode {
  static getType(): string {
    return "column-item";
  }

  static clone(node: ColumnItemNode): ColumnItemNode {
    return new ColumnItemNode(node.__key);
  }

  createDOM(_config: EditorConfig): HTMLElement {
    const dom = document.createElement("div");
    dom.style.minWidth = "0";
    dom.style.wordBreak = "break-word";
    dom.style.padding = "4px";
    dom.classList.add("editor-column-item");
    return dom;
  }

  updateDOM(): boolean {
    return false;
  }

  isShadowRoot(): boolean {
    return true;
  }

  canBeEmpty(): boolean {
    return false;
  }

  collapseAtStart(): boolean {
    const parent = this.getParent();
    if ($isColumnContainerNode(parent)) {
      const isFirst = this.getPreviousSibling() === null;

      // In second or subsequent columns: switch focus to previous column upon backspace
      if (!isFirst) {
        const prev = this.getPreviousSibling();
        if (prev !== null) {
          prev.selectEnd();
          return true;
        }
        return true;
      }

      // In first column: only delete if all columns in the container have no text content
      if (parent.getTextContent().trim() === "") {
        return $deleteContainerNode(parent);
      }

      // If first column is empty (but sibling columns have content), switch focus to previous element before columns
      if (this.getTextContent().trim() === "") {
        const prevSibling = parent.getPreviousSibling();
        if (prevSibling !== null) {
          prevSibling.selectEnd();
          return true;
        }
      }

      return true;
    }
    return false;
  }

  static importDOM(): DOMConversionMap | null {
    return {
      div: (domNode: HTMLElement) => {
        if (!domNode.hasAttribute("data-lexical-column-item")) {
          return null;
        }
        return {
          conversion: convertColumnItemElement,
          priority: 2,
        };
      },
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement("div");
    element.setAttribute("data-lexical-column-item", "true");
    element.style.minWidth = "0";
    element.style.wordBreak = "break-word";
    return { element };
  }

  static importJSON(_serializedNode: SerializedColumnItemNode): ColumnItemNode {
    return $createColumnItemNode();
  }

  exportJSON(): SerializedColumnItemNode {
    return {
      ...super.exportJSON(),
      type: "column-item",
      version: 1,
    };
  }
}

function convertColumnItemElement(_domNode: HTMLElement): DOMConversionOutput | null {
  return { node: $createColumnItemNode() };
}

export function $createColumnItemNode(): ColumnItemNode {
  return new ColumnItemNode();
}

export function $isColumnItemNode(node: LexicalNode | null | undefined): node is ColumnItemNode {
  return node instanceof ColumnItemNode;
}
