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
import { InlineMathDecorator } from "./inline-math-decorator";

export type SerializedInlineMathNode = Spread<
  {
    equation: string;
  },
  SerializedLexicalNode
>;

export const INLINE_MATH_NODE_TYPE = "inline-math";

function $convertInlineMathElement(domNode: Node): null | DOMConversionOutput {
  const element = domNode as HTMLElement;
  const equation = element.getAttribute("data-equation") || element.textContent || "";
  const node = $createInlineMathNode(equation.replace(/^\$|\$$/g, ""));
  return { node };
}

export class InlineMathNode extends DecoratorNode<JSX.Element> {
  __equation: string;

  static getType(): string {
    return INLINE_MATH_NODE_TYPE;
  }

  static clone(node: InlineMathNode): InlineMathNode {
    return new InlineMathNode(node.__equation, node.__key);
  }

  static importJSON(serializedNode: SerializedInlineMathNode): InlineMathNode {
    const node = $createInlineMathNode(serializedNode.equation);
    return node;
  }

  updateFromJSON(serializedNode: LexicalUpdateJSON<SerializedInlineMathNode>): this {
    return super.updateFromJSON(serializedNode);
  }

  static importDOM(): DOMConversionMap | null {
    return {
      span: (node: Node) => {
        const element = node as HTMLElement;
        if (element.hasAttribute("data-lexical-inline-math")) {
          return {
            conversion: $convertInlineMathElement,
            priority: 1,
          };
        }
        return null;
      },
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement("span");
    element.setAttribute("data-lexical-inline-math", "true");
    element.setAttribute("data-equation", this.__equation);
    element.textContent = `$${this.__equation}$`;
    return { element };
  }

  constructor(equation: string, key?: NodeKey) {
    super(key);
    this.__equation = equation;
  }

  exportJSON(): SerializedInlineMathNode {
    return {
      ...super.exportJSON(),
      type: INLINE_MATH_NODE_TYPE,
      equation: this.__equation,
    };
  }

  createDOM(config: EditorConfig): HTMLElement {
    const span = document.createElement("span");
    const className = config.theme.inlineMath;
    span.style.display = "inline-block";
    span.setAttribute("data-lexical-inline-math", "true");
    span.setAttribute("data-lexical-decorator", "true");
    span.setAttribute("contenteditable", "false");
    if (className) {
      span.className = className;
    }
    return span;
  }

  updateDOM(): false {
    return false;
  }

  isKeyboardSelectable(): boolean {
    return true;
  }

  getEquation(): string {
    return this.__equation;
  }

  setEquation(equation: string): void {
    const writable = this.getWritable();
    writable.__equation = equation;
  }

  decorate(): JSX.Element {
    return <InlineMathDecorator equation={this.__equation} nodeKey={this.getKey()} />;
  }
}

export function $createInlineMathNode(equation = ""): InlineMathNode {
  return $applyNodeReplacement(new InlineMathNode(equation));
}

export function $isInlineMathNode(node: LexicalNode | null | undefined): node is InlineMathNode {
  return node instanceof InlineMathNode;
}
