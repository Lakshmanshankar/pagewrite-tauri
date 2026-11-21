import { $createHorizontalRuleNode, $isHorizontalRuleNode, HorizontalRuleNode } from "@lexical/extension";
import {
  CHECK_LIST,
  type ElementTransformer,
  HEADING,
  ORDERED_LIST,
  QUOTE,
  TEXT_FORMAT_TRANSFORMERS,
  type TextMatchTransformer,
  type Transformer,
  UNORDERED_LIST,
} from "@lexical/markdown";
import type { LexicalNode } from "lexical";
import { $createInlineMathNode, $isInlineMathNode, InlineMathNode } from "../nodes/inline-math/inline-math-node";

export const INLINE_MATH: TextMatchTransformer = {
  dependencies: [InlineMathNode],
  export: (node, _exportChildren, _exportFormat) => {
    if (!$isInlineMathNode(node)) return null;
    return `$ ${node.getEquation()} $`;
  },
  importRegExp: /\$\s?([^$]+?)\s?\$/,
  regExp: /\$\s?([^$]+?)\s?\$$/,
  replace: (textNode, match) => {
    const equation = match[1];
    const mathNode = $createInlineMathNode(equation);
    textNode.replace(mathNode);
  },
  trigger: "$",
  type: "text-match",
};

export const HR: ElementTransformer = {
  dependencies: [HorizontalRuleNode],
  export: (node: LexicalNode) => {
    return $isHorizontalRuleNode(node) ? "---" : null;
  },
  regExp: /^(\*\*\*|---|___)\s*?$/,
  replace: (parentNode, _1, _2, isImport) => {
    const line = $createHorizontalRuleNode();
    if (isImport || parentNode.getNextSibling() != null) {
      parentNode.replace(line);
    } else {
      parentNode.insertBefore(line);
    }
    line.selectNext();
  },
  type: "element",
};

export const MD_TRANSFORMERS = [
  INLINE_MATH,
  ORDERED_LIST,
  UNORDERED_LIST,
  HEADING,
  TEXT_FORMAT_TRANSFORMERS,
  QUOTE,
  HR,
  CHECK_LIST,
] as Transformer[];
