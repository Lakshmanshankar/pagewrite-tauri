import {
  $isParagraphNode,
  type DOMConversion,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  ElementNode,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
  type Spread,
} from "lexical";
import { AlertTriangle, CircleCheck, CircleX, FileText, Info, Lightbulb, type LucideIcon } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { $deleteContainerNode } from "../utils/container-keyboard";
import { ensureElementPopoverTrigger } from "./element-popover-trigger";

export type CalloutVariant = "info" | "warning" | "error" | "success" | "note" | "tip" | "custom";

export type SerializedCalloutContainerNode = Spread<
  {
    variant: CalloutVariant;
    icon: string;
  },
  SerializedElementNode
>;

// Lucide icon components for each variant
const VARIANT_ICON_COMPONENTS: Record<Exclude<CalloutVariant, "custom">, LucideIcon> = {
  info: Info,
  warning: AlertTriangle,
  error: CircleX,
  success: CircleCheck,
  note: FileText,
  tip: Lightbulb,
};

export class CalloutContainerNode extends ElementNode {
  __variant: CalloutVariant;
  __icon: string;

  constructor(variant: CalloutVariant = "info", icon: string = "💡", key?: NodeKey) {
    super(key);
    this.__variant = variant;
    this.__icon = icon;
  }

  static getType(): string {
    return "callout-container";
  }

  static clone(node: CalloutContainerNode): CalloutContainerNode {
    return new CalloutContainerNode(node.__variant, node.__icon, node.__key);
  }

  private buildDOM(includePopoverTrigger: boolean): HTMLElement {
    const container = document.createElement("aside");
    container.classList.add("editor-callout", `variant-${this.__variant}`);
    container.setAttribute("data-callout", "true");
    container.setAttribute("data-variant", this.__variant);
    if (includePopoverTrigger) {
      ensureElementPopoverTrigger(container, {
        nodeType: this.getType(),
        ariaLabel: "Open callout controls",
      });
    }

    const iconEl = document.createElement("span");
    iconEl.classList.add("editor-callout-icon");
    iconEl.setAttribute("data-icon", "true");
    iconEl.style.display = "inline-flex";
    iconEl.style.alignItems = "center";
    iconEl.style.justifyContent = "center";
    iconEl.style.flexShrink = "0";

    // Use Lucide icon for predefined variants, emoji/text for custom
    if (this.__variant !== "custom") {
      const IconComponent = VARIANT_ICON_COMPONENTS[this.__variant];
      const iconSvg = renderToStaticMarkup(<IconComponent size={18} color="currentColor" strokeWidth={2.2} />);
      iconEl.innerHTML = iconSvg;
    } else {
      iconEl.textContent = this.__icon || "💡";
      iconEl.style.fontSize = "20px";
    }

    container.appendChild(iconEl);
    return container;
  }

  createDOM(): HTMLElement {
    return this.buildDOM(true);
  }

  isShadowRoot(): boolean {
    return true;
  }

  updateDOM(prevNode: CalloutContainerNode, dom: HTMLElement): boolean {
    if (this.__icon !== prevNode.__icon || this.__variant !== prevNode.__variant) {
      const iconEl = dom.querySelector("[data-icon]") as HTMLElement;
      if (iconEl) {
        if (this.__variant !== "custom") {
          const IconComponent = VARIANT_ICON_COMPONENTS[this.__variant];
          const iconSvg = renderToStaticMarkup(<IconComponent size={18} color="currentColor" strokeWidth={2.2} />);
          iconEl.innerHTML = iconSvg;
          iconEl.style.fontSize = "";
        } else {
          iconEl.innerHTML = "";
          iconEl.textContent = this.__icon || "💡";
          iconEl.style.fontSize = "20px";
        }
      }
      dom.setAttribute("data-variant", this.__variant);
      ensureElementPopoverTrigger(dom, {
        nodeType: this.getType(),
        ariaLabel: "Open callout controls",
      });
      dom.className = `editor-callout variant-${this.__variant}`;
      return true;
    }
    return false;
  }

  exportJSON(): SerializedCalloutContainerNode {
    return {
      ...super.exportJSON(),
      variant: this.__variant,
      icon: this.__icon,
    };
  }

  static importDOM(): DOMConversionMap {
    return {
      aside: (): DOMConversion<HTMLElement> | null => {
        return {
          conversion: (domNode: HTMLElement): DOMConversionOutput => {
            if (domNode.hasAttribute("data-callout") && domNode.classList.contains("editor-callout")) {
              const variant = (domNode.getAttribute("data-variant") as CalloutVariant) || "info";
              const iconEl = domNode.querySelector("[data-icon]");

              // For custom variant, extract text content; for others, icon will be from Lucide
              let icon = "";
              if (variant === "custom") {
                icon = iconEl?.textContent || "💡";
              }

              return {
                node: $createCalloutContainerNode(variant, icon),
              };
            }
            return { node: null };
          },
          priority: 1,
        };
      },
    };
  }

  static importJSON(json: SerializedCalloutContainerNode): CalloutContainerNode {
    return new CalloutContainerNode(json.variant, json.icon);
  }

  exportDOM(): DOMExportOutput {
    const element = this.buildDOM(false);
    return { element };
  }

  canBeEmpty(): boolean {
    return false;
  }

  isInline(): boolean {
    return false;
  }

  getVariant(): CalloutVariant {
    return this.__variant;
  }

  getIcon(): string {
    return this.__icon;
  }

  setVariant(variant: CalloutVariant): void {
    const writable = this.getWritable();
    writable.__variant = variant;
  }

  setIcon(icon: string): void {
    const writable = this.getWritable();
    writable.__icon = icon;
  }

  collapseAtStart(): boolean {
    const children = this.getChildren();
    if (children.length === 1 && $isParagraphNode(children[0]) && children[0].getTextContent() === "") {
      return $deleteContainerNode(this);
    }
    return false;
  }
}

export function $createCalloutContainerNode(
  variant: CalloutVariant = "info",
  icon: string = "💡",
): CalloutContainerNode {
  return new CalloutContainerNode(variant, icon);
}

export function $isCalloutContainerNode(node: LexicalNode | null | undefined): node is CalloutContainerNode {
  return node instanceof CalloutContainerNode;
}
