import { CodeNode, type SerializedCodeNode } from "@lexical/code";
import type {
  DOMConversion,
  DOMConversionMap,
  DOMConversionOutput,
  DOMExportOutput,
  EditorConfig,
  ElementDOMSlot,
  LexicalNode,
  NodeKey,
  Spread,
} from "lexical";
import { ensureElementPopoverTrigger } from "./element-popover-trigger";

const LANGUAGE_DATA_ATTRIBUTE = "data-language";
const HIGHLIGHT_LANGUAGE_DATA_ATTRIBUTE = "data-highlight-language";
const THEME_DATA_ATTRIBUTE = "data-theme";
const RENDER_AS_HTML_ATTRIBUTE = "data-render-as-html";

const EYE_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';

export type SerializedCodeBlockNode = Spread<
  {
    renderAsHtml: boolean;
  },
  SerializedCodeNode
>;

function isCodeLikeElement(node: HTMLElement): boolean {
  return node.tagName === "PRE" || node.style.fontFamily.includes("monospace");
}

function convertCodeElement(domNode: HTMLElement): DOMConversionOutput {
  const languageAttribute = domNode.getAttribute(LANGUAGE_DATA_ATTRIBUTE);
  const language = languageAttribute === null ? undefined : languageAttribute;
  const renderAsHtml = domNode.getAttribute(RENDER_AS_HTML_ATTRIBUTE) === "true";

  return {
    node: $createCodeBlockNode(language, undefined, renderAsHtml),
  };
}

export class CodeBlockNode extends CodeNode {
  __renderAsHtml: boolean;
  constructor(language?: string, renderAsHtml = false, key?: NodeKey) {
    super(language, key);
    this.__renderAsHtml = renderAsHtml;
  }

  static getType(): string {
    return "code";
  }

  static clone(node: CodeBlockNode): CodeBlockNode {
    return new CodeBlockNode(node.getLanguage() ?? undefined, node.__renderAsHtml, node.__key);
  }

  static importDOM(): DOMConversionMap {
    return {
      code: (node: HTMLElement): DOMConversion<HTMLElement> | null => {
        const isMultiLine =
          node.textContent != null && (/\r?\n/.test(node.textContent) || node.querySelector("br") !== null);
        return isMultiLine
          ? {
              conversion: convertCodeElement,
              priority: 1,
            }
          : null;
      },
      div: (node: HTMLElement): DOMConversion<HTMLElement> | null => {
        if (!isCodeLikeElement(node)) {
          return null;
        }

        return {
          conversion: convertCodeElement,
          priority: 1,
        };
      },
      pre: (): DOMConversion<HTMLElement> => ({
        conversion: convertCodeElement,
        priority: 0,
      }),
    };
  }

  static importJSON(serializedNode: SerializedCodeBlockNode): CodeBlockNode {
    return $createCodeBlockNode().updateFromJSON(serializedNode);
  }

  updateFromJSON(serializedNode: SerializedCodeBlockNode): this {
    return super.updateFromJSON(serializedNode).setRenderAsHtml(serializedNode.renderAsHtml ?? false);
  }

  private applyAttributes(element: HTMLElement): void {
    if (this.__renderAsHtml) {
      element.setAttribute(RENDER_AS_HTML_ATTRIBUTE, "true");
    } else {
      element.removeAttribute(RENDER_AS_HTML_ATTRIBUTE);
    }
  }

  private buildDOM(config: EditorConfig): HTMLElement {
    const wrapper = document.createElement("div");
    wrapper.classList.add("editor-code-block-wrapper");

    const codeElement = super.createDOM(config);
    this.applyAttributes(codeElement);

    wrapper.appendChild(codeElement);

    const isMermaid = this.getLanguage() === "mermaid";
    const previewBtn = document.createElement("button");
    previewBtn.type = "button";
    previewBtn.classList.add("editor-mermaid-preview-btn");
    previewBtn.setAttribute("data-mermaid-preview-btn", "true");
    previewBtn.setAttribute("contenteditable", "false");
    previewBtn.setAttribute("draggable", "false");
    previewBtn.setAttribute("aria-label", "Preview Mermaid diagram in canvas");
    previewBtn.style.display = isMermaid ? "inline-flex" : "none";
    previewBtn.style.right = "56px";
    previewBtn.style.paddingRight = "12px";
    previewBtn.innerHTML = `${EYE_ICON_SVG}<span>Preview</span>`;
    wrapper.appendChild(previewBtn);

    ensureElementPopoverTrigger(wrapper, {
      nodeType: this.getType(),
      ariaLabel: "Open code block controls",
    });

    return wrapper;
  }

  createDOM(config: EditorConfig): HTMLElement {
    return this.buildDOM(config);
  }

  getDOMSlot(element: HTMLElement): ElementDOMSlot<HTMLElement> {
    const codeElement = element.querySelector("code");
    if (codeElement instanceof HTMLElement) {
      return super.getDOMSlot(element).withElement(codeElement);
    }
    return super.getDOMSlot(element);
  }

  updateDOM(prevNode: CodeBlockNode, dom: HTMLElement, _config: EditorConfig): boolean {
    const codeElement = dom.querySelector("code");
    const targetElement = codeElement instanceof HTMLElement ? codeElement : dom;

    const language = this.getLanguage();
    const prevLanguage = prevNode.getLanguage();

    if (language) {
      if (language !== prevLanguage) {
        targetElement.setAttribute(LANGUAGE_DATA_ATTRIBUTE, language);
      }
    } else if (prevLanguage) {
      targetElement.removeAttribute(LANGUAGE_DATA_ATTRIBUTE);
    }

    if (language !== prevLanguage) {
      const previewBtn = dom.querySelector("[data-mermaid-preview-btn]") as HTMLElement | null;
      if (previewBtn) {
        previewBtn.style.display = language === "mermaid" ? "inline-flex" : "none";
      }
    }

    const isSyntaxHighlightSupported = this.getIsSyntaxHighlightSupported();
    const prevIsSyntaxHighlightSupported = prevNode.getIsSyntaxHighlightSupported();

    if (prevIsSyntaxHighlightSupported && prevLanguage) {
      if (isSyntaxHighlightSupported && language) {
        if (language !== prevLanguage) {
          targetElement.setAttribute(HIGHLIGHT_LANGUAGE_DATA_ATTRIBUTE, language);
        }
      } else {
        targetElement.removeAttribute(HIGHLIGHT_LANGUAGE_DATA_ATTRIBUTE);
      }
    } else if (isSyntaxHighlightSupported && language) {
      targetElement.setAttribute(HIGHLIGHT_LANGUAGE_DATA_ATTRIBUTE, language);
    }

    const theme = this.getTheme();
    const prevTheme = prevNode.getTheme();

    if (theme) {
      if (theme !== prevTheme) {
        targetElement.setAttribute(THEME_DATA_ATTRIBUTE, theme);
      }
    } else if (prevTheme) {
      targetElement.removeAttribute(THEME_DATA_ATTRIBUTE);
    }

    const style = this.getStyle();
    const prevStyle = prevNode.getStyle();

    if (style) {
      if (style !== prevStyle) {
        targetElement.setAttribute("style", style);
      }
    } else if (prevStyle) {
      targetElement.removeAttribute("style");
    }

    if (prevNode.__renderAsHtml !== this.__renderAsHtml) {
      this.applyAttributes(targetElement);
    }

    return false;
  }

  exportJSON(): SerializedCodeBlockNode {
    return {
      ...super.exportJSON(),
      renderAsHtml: this.getRenderAsHtml(),
    };
  }

  exportDOM(editor: Parameters<CodeNode["exportDOM"]>[0]): DOMExportOutput {
    const output = super.exportDOM(editor);

    if (output.element instanceof HTMLElement) {
      this.applyAttributes(output.element);
    }

    return output;
  }

  setLanguage(language?: string): this {
    const writable = super.setLanguage(language) as this;
    if (language !== "html") {
      writable.setRenderAsHtml(false);
    }
    return writable;
  }

  setRenderAsHtml(renderAsHtml: boolean): this {
    const writable = this.getWritable();
    writable.__renderAsHtml = renderAsHtml;
    return writable;
  }

  getRenderAsHtml(): boolean {
    return this.getLatest().__renderAsHtml;
  }
}

export function $createCodeBlockNode(language?: string, theme?: string, renderAsHtml = false): CodeBlockNode {
  const node = new CodeBlockNode(language, renderAsHtml);
  if (theme) {
    node.setTheme(theme);
  }
  return node;
}

export function $isCodeBlockNode(node: LexicalNode | null | undefined): node is CodeBlockNode {
  return node instanceof CodeBlockNode;
}
