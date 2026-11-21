import { $deleteContainerNode } from "../../utils/container-keyboard";
import { $isTabsContainerNode } from "./tabs-container-node";
import {
  type DOMConversion,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  ElementNode,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
  type LexicalEditor,
  type EditorConfig,
  type Spread,
} from "lexical";

export type SerializedTabItemNode = Spread<
  {
    title: string;
    value: string;
  },
  SerializedElementNode
>;

export class TabItemNode extends ElementNode {
  __title: string;
  __value: string;

  constructor(title: string = "Tab", value: string = "tab-1", key?: NodeKey) {
    super(key);
    this.__title = title;
    this.__value = value;
  }

  static getType(): string {
    return "tab-item";
  }

  static clone(node: TabItemNode): TabItemNode {
    return new TabItemNode(node.__title, node.__value, node.__key);
  }

  setTitle(title: string): void {
    const writable = this.getWritable();
    writable.__title = title;

    const parent = this.getParent();
    if (parent && $isTabsContainerNode(parent)) {
      parent.getWritable();
    }
  }

  getTitle(): string {
    return this.__title;
  }

  getValue(): string {
    return this.__value;
  }

  createDOM(_config: EditorConfig, _editor: LexicalEditor): HTMLElement {
    const container = document.createElement("div");
    container.classList.add("editor-tab-item");
    container.setAttribute("data-tab-item", "true");
    container.setAttribute("data-tab-value", this.__value);

    const parent = this.getParent();
    if (parent && $isTabsContainerNode(parent)) {
      const isActive = parent.getActiveTab() === this.__value;
      container.style.display = isActive ? "block" : "none";
    } else {
      container.style.display = "none";
    }

    return container;
  }

  updateDOM(prevNode: TabItemNode, dom: HTMLElement): boolean {
    if (this.__value !== prevNode.__value) {
      dom.setAttribute("data-tab-value", this.__value);
    }

    const parent = this.getParent();
    if (parent && $isTabsContainerNode(parent)) {
      const isActive = parent.getActiveTab() === this.__value;
      dom.style.display = isActive ? "block" : "none";
    }
    return false;
  }

  exportJSON(): SerializedTabItemNode {
    return {
      ...super.exportJSON(),
      title: this.__title,
      value: this.__value,
      type: "tab-item",
      version: 1,
    };
  }

  static importJSON(json: SerializedTabItemNode): TabItemNode {
    return new TabItemNode(json.title, json.value);
  }

  static importDOM(): DOMConversionMap {
    return {
      div: (): DOMConversion<HTMLElement> | null => {
        return {
          conversion: (domNode: HTMLElement): DOMConversionOutput => {
            if (domNode.hasAttribute("data-tab-item") && domNode.classList.contains("editor-tab-item")) {
              const value = domNode.getAttribute("data-tab-value") || "tab-1";
              return { node: $createTabItemNode("Tab", value) };
            }
            return { node: null };
          },
          priority: 1,
        };
      },
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement("div");
    element.classList.add("editor-tab-item");
    element.setAttribute("data-tab-item", "true");
    element.setAttribute("data-tab-value", this.__value);
    return { element };
  }

  canBeEmpty(): boolean {
    return false;
  }

  isShadowRoot(): boolean {
    return true;
  }

  collapseAtStart(): boolean {
    const parent = this.getParent();
    if ($isTabsContainerNode(parent)) {
      const isFirst = this.getPreviousSibling() === null;

      // In second or subsequent tabs: never delete the tabs container
      if (!isFirst) {
        return true;
      }

      // In first tab: only delete if all tabs in the container have no text content
      if (parent.getTextContent().trim() === "") {
        return $deleteContainerNode(parent);
      }

      // First tab is empty, but sibling tabs still have content: do not delete
      return true;
    }
    return false;
  }
}

export function $createTabItemNode(title: string = "Tab", value: string = "tab-1"): TabItemNode {
  return new TabItemNode(title, value);
}

export function $isTabItemNode(node: LexicalNode | null | undefined): node is TabItemNode {
  return node instanceof TabItemNode;
}
