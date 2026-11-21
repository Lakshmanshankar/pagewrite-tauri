import {
  $createParagraphNode,
  $createTextNode,
  type DOMConversion,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  type EditorConfig,
  ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
  type Spread,
} from "lexical";
import { OPEN_ELEMENT_POPOVER_COMMAND } from "../../plugins/element-popover/types";
import { ensureElementPopoverTrigger } from "../element-popover-trigger";
import { $createTabItemNode, $isTabItemNode } from "./tab-item-node";

export type SerializedTabsContainerNode = Spread<
  {
    activeTab: string;
  },
  SerializedElementNode
>;

export class TabsContainerNode extends ElementNode {
  __activeTab: string;

  constructor(activeTab: string = "tab-1", key?: NodeKey) {
    super(key);
    this.__activeTab = activeTab;
  }

  static getType(): string {
    return "tabs-container";
  }

  static clone(node: TabsContainerNode): TabsContainerNode {
    return new TabsContainerNode(node.__activeTab, node.__key);
  }

  setActiveTab(activeTab: string): void {
    const writable = this.getWritable();
    writable.__activeTab = activeTab;

    // Mark children dirty so they update their display
    this.getChildren().forEach((child) => {
      if ($isTabItemNode(child)) {
        child.getWritable();
      }
    });
  }

  getActiveTab(): string {
    return this.__activeTab;
  }

  private buildDOM(): HTMLElement {
    const container = document.createElement("div");
    container.classList.add("editor-tabs-container");
    container.setAttribute("data-tabs-container", "true");
    container.setAttribute("data-active-tab", this.__activeTab);

    const header = document.createElement("div");
    header.classList.add("editor-tabs-header");
    header.setAttribute("contenteditable", "false");
    header.setAttribute("data-tabs-header", "true");

    container.appendChild(header);

    return container;
  }

  createDOM(_config: EditorConfig, _editor: LexicalEditor): HTMLElement {
    const dom = this.buildDOM();
    dom.addEventListener("tab-click", (e: any) => {
      _editor.update(() => {
        const writable = this.getWritable();
        if (writable.__activeTab !== e.detail.value) {
          writable.setActiveTab(e.detail.value);
        }
      });
    });
    dom.addEventListener("tab-add", () => {
      _editor.update(() => {
        const writable = this.getWritable();
        const tabCount = writable.getChildrenSize() + 1;
        const newValue = `tab-${Date.now()}`;
        const newTab = $createTabItemNode(`Tab ${tabCount}`, newValue);
        const paragraph = $createParagraphNode().append($createTextNode(""));
        newTab.append(paragraph);
        writable.append(newTab);
        writable.setActiveTab(newValue);
      });
    });

    dom.addEventListener("tab-context-menu", (e: any) => {
      e.preventDefault();
      _editor.dispatchCommand(OPEN_ELEMENT_POPOVER_COMMAND, {
        nodeKey: e.detail.nodeKey,
        nodeType: e.detail.nodeType,
        anchorRect: e.detail.target.getBoundingClientRect(),
      });
    });

    ensureElementPopoverTrigger(dom, {
      nodeType: this.getType(),
      ariaLabel: "Open tabs controls",
    });

    return dom;
  }

  updateDOM(prevNode: TabsContainerNode, dom: HTMLElement): boolean {
    // ALWAYS rebuild headers because children titles/values might have changed
    const header = dom.querySelector(".editor-tabs-header") as HTMLElement;
    if (header) {
      header.innerHTML = "";
      const children = this.getChildren();
      children.forEach((child) => {
        if ($isTabItemNode(child)) {
          const btn = document.createElement("button");
          btn.classList.add("editor-tab-button");
          btn.setAttribute("data-tab-target", child.getValue());
          btn.textContent = child.getTitle();
          if (this.__activeTab === child.getValue()) {
            btn.classList.add("active");
          }
          btn.addEventListener("click", (e) => {
            e.preventDefault();
            if (this.__activeTab !== child.getValue()) {
              dom.dispatchEvent(
                new CustomEvent("tab-click", {
                  detail: { value: child.getValue() },
                  bubbles: false,
                }),
              );
            }
          });

          btn.addEventListener("contextmenu", (e: MouseEvent) => {
            e.preventDefault();
          });

          btn.addEventListener("dblclick", (e: MouseEvent) => {
            e.preventDefault();
            dom.dispatchEvent(
              new CustomEvent("tab-context-menu", {
                detail: { nodeKey: child.getKey(), nodeType: child.getType(), target: btn },
                bubbles: false,
              }),
            );
          });

          header.appendChild(btn);
        }
      });
    }

    if (this.__activeTab !== prevNode.__activeTab) {
      dom.setAttribute("data-active-tab", this.__activeTab);
    }

    return false;
  }

  exportJSON(): SerializedTabsContainerNode {
    return {
      ...super.exportJSON(),
      activeTab: this.__activeTab,
      type: "tabs-container",
      version: 1,
    };
  }

  static importJSON(json: SerializedTabsContainerNode): TabsContainerNode {
    return new TabsContainerNode(json.activeTab);
  }

  static importDOM(): DOMConversionMap {
    return {
      div: (): DOMConversion<HTMLElement> | null => {
        return {
          conversion: (domNode: HTMLElement): DOMConversionOutput => {
            if (domNode.hasAttribute("data-tabs-container") && domNode.classList.contains("editor-tabs-container")) {
              const activeTab = domNode.getAttribute("data-active-tab") || "tab-1";
              return { node: $createTabsContainerNode(activeTab) };
            }
            return { node: null };
          },
          priority: 1,
        };
      },
    };
  }

  exportDOM(): DOMExportOutput {
    const element = this.buildDOM();
    return { element };
  }
}

export function $createTabsContainerNode(activeTab: string = "tab-1"): TabsContainerNode {
  return new TabsContainerNode(activeTab);
}

export function $isTabsContainerNode(node: LexicalNode | null | undefined): node is TabsContainerNode {
  return node instanceof TabsContainerNode;
}
