import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { mergeRegister } from "@lexical/utils";
import {
  $getNodeByKey,
  $getState,
  $setState,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
  createState,
  type LexicalEditor,
  type LexicalNode,
  type ValueOrUpdater,
} from "lexical";
import { useEffect } from "react";

export type Variant = string | string[];
export const NO_VARIANT: string = "";

function parseVariant(v: unknown): Variant {
  if (typeof v === "string") {
    if (v.startsWith("[")) {
      try {
        const parsed = JSON.parse(v);
        return Array.isArray(parsed) ? parsed : v;
      } catch {
        return v;
      }
    }
    return v;
  }
  return NO_VARIANT;
}

function unparseVariant(variant: Variant): string {
  if (Array.isArray(variant)) {
    return variant.length > 0 ? JSON.stringify(variant) : "";
  }
  return typeof variant === "string" ? variant : "";
}

function areVariantsEqual(a: Variant, b: Variant): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }
  return false;
}

export const variantState = createState("variant", {
  isEqual: areVariantsEqual,
  parse: parseVariant,
  unparse: unparseVariant,
});

export function $getVariant(node: LexicalNode): Variant {
  return $getState(node, variantState);
}

export function $setVariant<T extends LexicalNode>(node: T, valueOrUpdater: ValueOrUpdater<Variant>): T {
  return $setState(node, variantState, valueOrUpdater);
}

export function $clearVariant<T extends LexicalNode>(node: T): T {
  return $setVariant(node, NO_VARIANT);
}

export function $hasVariant(node: LexicalNode): boolean {
  const variant = $getVariant(node);
  if (Array.isArray(variant)) {
    return variant.length > 0;
  }
  return variant !== NO_VARIANT && variant !== "";
}

export function $addToVariantArray<T extends LexicalNode>(node: T, value: string, editor: LexicalEditor) {
  editor.update(() => {
    return $setVariant(node, (prev) => {
      const arr = Array.isArray(prev) ? prev : prev ? [prev] : [];
      return arr.includes(value) ? arr : [...arr, value];
    });
  });
  return value;
}

export function $removeFromVariantArray<T extends LexicalNode>(node: T, value: string): T {
  return $setVariant(node, (prev) => {
    if (Array.isArray(prev)) {
      const filtered = prev.filter((v) => v !== value);
      return filtered.length > 0 ? filtered : NO_VARIANT;
    }
    return prev === value ? NO_VARIANT : prev;
  });
}

export const SET_VARIANT_COMMAND = createCommand<{
  nodeKey: string;
  variant: Variant;
}>("SET_VARIANT_COMMAND");

export const CLEAR_VARIANT_COMMAND = createCommand<{
  nodeKey: string;
}>("CLEAR_VARIANT_COMMAND");

export const ADD_VARIANT_COMMAND = createCommand<{
  nodeKey: string;
  variant: string;
}>("ADD_VARIANT_COMMAND");

export const REMOVE_VARIANT_COMMAND = createCommand<{
  nodeKey: string;
  variant: string;
}>("REMOVE_VARIANT_COMMAND");

export function registerVariantState(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerCommand(
      SET_VARIANT_COMMAND,
      ({ nodeKey, variant }) => {
        editor.update(() => {
          const node = $getNodeByKey(nodeKey);
          if (node) {
            $setVariant(node, variant);
          }
        });
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    ),

    editor.registerCommand(
      CLEAR_VARIANT_COMMAND,
      ({ nodeKey }) => {
        editor.update(() => {
          const node = $getNodeByKey(nodeKey);
          if (node) {
            $clearVariant(node);
          }
        });
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    ),

    editor.registerCommand(
      ADD_VARIANT_COMMAND,
      ({ nodeKey, variant }) => {
        editor.update(() => {
          const node = $getNodeByKey(nodeKey);
          if (node) {
            $addToVariantArray(node, variant, editor);
          }
        });
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    ),

    editor.registerCommand(
      REMOVE_VARIANT_COMMAND,
      ({ nodeKey, variant }) => {
        editor.update(() => {
          const node = $getNodeByKey(nodeKey);
          if (node) {
            $removeFromVariantArray(node, variant);
          }
        });
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    ),
  );
}

export function exportNodeVariant(node: LexicalNode): string | null {
  const variant = $getVariant(node);
  if (!variant || variant === NO_VARIANT) return null;
  return unparseVariant(variant);
}

export function importNodeVariant(node: LexicalNode, data: string): void {
  if (data) {
    const variant = parseVariant(data);
    $setVariant(node, variant);
  }
}

export function $getNodesWithVariants(): Map<string, LexicalNode> {
  const nodesWithVariants = new Map<string, LexicalNode>();
  return nodesWithVariants;
}

export function VariantStatePlugin(): null {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return registerVariantState(editor);
  }, [editor]);

  return null;
}
