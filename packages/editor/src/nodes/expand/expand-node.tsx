import {
  $isParagraphNode,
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
import { ChevronRight } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { $deleteContainerNode } from "../../utils/container-keyboard";
import { ensureElementPopoverTrigger } from "../element-popover-trigger";

export type SerializedExpandNode = Spread<
  {
    title: string;
    open: boolean;
  },
  SerializedElementNode
>;

export class ExpandNode extends ElementNode {
  __title: string;
  __open: boolean;

  constructor(title: string = "Expand", open: boolean = false, key?: NodeKey) {
    super(key);
    this.__title = title;
    this.__open = open;
  }

  setTitle(title: string): void {
    const writable = this.getWritable();
    writable.__title = title;
  }

  getOpen(): boolean {
    return this.__open;
  }

  static getType(): string {
    return "expand";
  }

  static clone(node: ExpandNode): ExpandNode {
    return new ExpandNode(node.__title, node.__open, node.__key);
  }

  private buildDOM(includeListener: boolean, editor?: LexicalEditor): HTMLElement {
    const container = document.createElement("div");
    container.classList.add("editor-expand-node");
    container.setAttribute("data-expand", "true");
    container.setAttribute("data-open", String(this.__open));

    const header = document.createElement("div");
    header.classList.add("editor-expand-title");
    header.setAttribute("data-header", "true");
    header.setAttribute("contenteditable", "false");

    const titleSpan = document.createElement("input");
    titleSpan.value = this.__title;
    titleSpan.classList.add("editor-expand-title-text");
    titleSpan.style.background = "transparent";
    titleSpan.style.border = "none";
    titleSpan.style.outline = "none";
    titleSpan.style.fontFamily = "var(--editor-font-family)";
    titleSpan.style.fontSize = "inherit";
    titleSpan.style.fontWeight = "inherit";
    titleSpan.style.color = "inherit";
    titleSpan.style.padding = "0";
    titleSpan.style.margin = "0";
    // Prevent Lexical from handling events inside the title
    titleSpan.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
      }
    });
    titleSpan.addEventListener("keypress", (e) => e.stopPropagation());

    const iconSpan = document.createElement("span");
    iconSpan.classList.add("editor-expand-icon");
    const iconSvg = renderToStaticMarkup(<ChevronRight size={18} color="currentColor" strokeWidth={2.2} />);
    iconSpan.innerHTML = iconSvg;

    // Rotation for open state
    if (this.__open) {
      iconSpan.style.transform = "rotate(90deg)";
    }
    iconSpan.style.transition = "transform 0.2s ease";

    header.appendChild(iconSpan);
    header.appendChild(titleSpan);

    if (includeListener && editor) {
      titleSpan.addEventListener("input", () => {
        editor.update(() => {
          const node = this.getWritable();
          node.__title = titleSpan.value || "";
        });
      });

      header.addEventListener("click", (e: MouseEvent) => {
        if (e.target === titleSpan) {
          return;
        }
        e.preventDefault();
        editor.update(() => {
          const node = this.getWritable();
          node.__open = !node.__open;
        });
      });
    }

    container.appendChild(header);

    ensureElementPopoverTrigger(container, {
      nodeType: this.getType(),
      ariaLabel: "Open expand controls",
    });

    return container;
  }

  createDOM(_config: EditorConfig, _editor: LexicalEditor): HTMLElement {
    return this.buildDOM(true, _editor);
  }

  updateDOM(prevNode: ExpandNode, dom: HTMLElement): boolean {
    if (this.__open !== prevNode.__open) {
      dom.setAttribute("data-open", String(this.__open));
      const iconSpan = dom.querySelector(".editor-expand-icon") as HTMLElement;
      if (iconSpan) {
        iconSpan.style.transform = this.__open ? "rotate(90deg)" : "rotate(0deg)";
      }
    }

    if (this.__title !== prevNode.__title) {
      const titleSpan = dom.querySelector(".editor-expand-title-text") as HTMLInputElement;
      if (titleSpan && titleSpan.value !== this.__title) {
        titleSpan.value = this.__title;
      }
    }

    return false;
  }

  exportJSON(): SerializedExpandNode {
    return {
      ...super.exportJSON(),
      title: this.__title,
      open: this.__open,
      type: "expand",
      version: 1,
    };
  }

  static importJSON(json: SerializedExpandNode): ExpandNode {
    return new ExpandNode(json.title, json.open);
  }

  static importDOM(): DOMConversionMap {
    return {
      div: (): DOMConversion<HTMLElement> | null => {
        return {
          conversion: (domNode: HTMLElement): DOMConversionOutput => {
            if (domNode.hasAttribute("data-expand") && domNode.classList.contains("editor-expand-node")) {
              const titleNode = domNode.querySelector(".editor-expand-title-text");
              const title = titleNode?.textContent || "Expand";
              const open = domNode.getAttribute("data-open") === "true";
              return { node: $createExpandNode(title, open) };
            }
            return { node: null };
          },
          priority: 1,
        };
      },
    };
  }

  exportDOM(): DOMExportOutput {
    const element = this.buildDOM(false);
    return { element };
  }

  canBeEmpty(): boolean {
    return false;
  }

  isShadowRoot(): boolean {
    return true;
  }

  isInline(): boolean {
    return false;
  }

  collapseAtStart(): boolean {
    const children = this.getChildren();
    if (children.length === 1 && $isParagraphNode(children[0]) && children[0].getTextContent() === "") {
      return $deleteContainerNode(this);
    }
    return false;
  }

  // Lexical appends children directly to the node returned by createDOM.
  // We need children to be appended AFTER the header.
  // The simplest way is to let Lexical append to container, which will put them after header.
}

export function $createExpandNode(title: string = "Expand", open: boolean = false): ExpandNode {
  return new ExpandNode(title, open);
}

export function $isExpandNode(node: LexicalNode | null | undefined): node is ExpandNode {
  return node instanceof ExpandNode;
}
