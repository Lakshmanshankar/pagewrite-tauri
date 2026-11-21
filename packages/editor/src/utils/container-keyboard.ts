import { mergeRegister } from "@lexical/utils";
import {
  $createParagraphNode,
  $getSelection,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  BLUR_COMMAND,
  CLICK_COMMAND,
  COMMAND_PRIORITY_HIGH,
  type ElementNode,
  KEY_BACKSPACE_COMMAND,
  KEY_DOWN_COMMAND,
  KEY_ENTER_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type RangeSelection,
} from "lexical";

export interface ContainerEnterOptions<T extends ElementNode> {
  /**
   * Predicate to check if a node is the container element
   */
  isTargetNode: (node: LexicalNode | null | undefined) => node is T;

  /**
   * Optional custom handler when Enter is pressed at the end for the target number of times.
   * Return true if handled.
   */
  onExit?: (node: T, editor: LexicalEditor) => boolean;

  /**
   * Number of consecutive Enters at the end required to exit. Defaults to 2.
   */
  enterCountToExit?: number;
}

export interface ContainerKeyboardOptions<T extends ElementNode> extends ContainerEnterOptions<T> {
  /**
   * Optional custom check for whether the container is considered empty.
   * If omitted, default `$isContainerNodeEmpty` is used.
   */
  isNodeEmpty?: (node: T) => boolean;

  /**
   * Optional custom handler for deleting the container when Backspace is pressed on an empty node.
   * Return true if handled.
   */
  onDelete?: (node: T, editor: LexicalEditor) => boolean;
}

const IGNORED_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "CapsLock", "NumLock", "ScrollLock"]);

/**
 * Checks whether an element node contains no content (no non-empty text, no non-text elements).
 */
export function $isContainerNodeEmpty(container: ElementNode): boolean {
  if (container.getTextContent().trim() !== "") {
    return false;
  }
  const children = container.getChildren();
  for (const child of children) {
    if (!$isElementNode(child)) {
      return false;
    }
    for (const descendant of child.getChildren()) {
      if (!$isTextNode(descendant) || descendant.getTextContent().trim() !== "") {
        return false;
      }
    }
  }
  return true;
}

/**
 * Deletes a container node and preserves focus on adjacent elements or a newly created paragraph.
 */
export function $deleteContainerNode(container: ElementNode): boolean {
  const prevSibling = container.getPreviousSibling();
  const nextSibling = container.getNextSibling();

  if (prevSibling !== null) {
    prevSibling.selectEnd();
    container.remove();
    return true;
  }

  if (nextSibling !== null) {
    nextSibling.selectStart();
    container.remove();
    return true;
  }

  const paragraph = $createParagraphNode();
  container.replace(paragraph);
  paragraph.select();
  return true;
}

/**
 * Checks if target is ancestor of node, or node itself.
 */
function isDescendantOf(node: LexicalNode, target: LexicalNode): boolean {
  let current: LexicalNode | null = node;
  while (current !== null) {
    if (current.getKey() === target.getKey()) {
      return true;
    }
    current = current.getParent();
  }
  return false;
}

/**
 * Finds the nearest matching parent container node from anchorNode.
 */
export function $findMatchingParentContainer<T extends ElementNode>(
  startNode: LexicalNode,
  isTargetNode: (node: LexicalNode | null | undefined) => node is T,
): T | null {
  let current: LexicalNode | null = startNode;
  while (current !== null) {
    if (isTargetNode(current)) {
      return current;
    }
    current = current.getParent();
  }
  return null;
}

/**
 * Checks if selection is at the end of the given node.
 */
export function $isSelectionAtEndOfNode(selection: RangeSelection, node: ElementNode): boolean {
  if (!selection.isCollapsed()) {
    return false;
  }

  if (node.getTextContent().length === 0) {
    return true;
  }

  const anchorNode = selection.anchor.getNode();
  const anchorOffset = selection.anchor.offset;

  if (anchorNode.getKey() === node.getKey()) {
    return anchorOffset === node.getChildrenSize();
  }

  const lastDescendant = node.getLastDescendant();
  if (!lastDescendant) {
    return true;
  }

  if (anchorNode.getKey() === lastDescendant.getKey()) {
    if ($isTextNode(anchorNode)) {
      return anchorOffset === anchorNode.getTextContentSize();
    }
    return true;
  }

  return false;
}

/**
 * Cleans up trailing empty paragraphs created by consecutive Enters at the end of a container.
 */
export function $cleanTrailingEmptyParagraphs(container: ElementNode): void {
  let currentLast = container.getLastChild();
  while (
    currentLast &&
    $isParagraphNode(currentLast) &&
    currentLast.getTextContent() === "" &&
    container.getChildrenSize() > 1
  ) {
    const prev = currentLast.getPreviousSibling();
    currentLast.remove();
    currentLast = prev;
  }
}

/**
 * Exits a container node by cleaning trailing empty paragraphs and focusing on the next node
 * (or creating a paragraph after the container if none exists).
 */
export function $exitContainerNode(container: ElementNode): boolean {
  $cleanTrailingEmptyParagraphs(container);

  const parent = container.getParent();
  const isNested = parent !== null && parent.getKey() !== "root";

  // If container is an inner child (e.g. ColumnItemNode) and has a sibling of the same type,
  // and is not a TabItemNode (which is hidden when inactive), focus the next sibling.
  const nextSibling = container.getNextSibling();
  if (
    isNested &&
    nextSibling &&
    $isElementNode(nextSibling) &&
    nextSibling.getType() === container.getType() &&
    container.getType() !== "tab-item"
  ) {
    nextSibling.selectStart();
    return true;
  }

  // Find top-level container to exit after
  let target: ElementNode = isNested ? parent : container;
  while (target.getParent() !== null && target.getParent()?.getKey() !== "root") {
    target = target.getParent()!;
  }

  const targetNext = target.getNextSibling();
  if ($isParagraphNode(targetNext) && targetNext.getTextContent() === "") {
    targetNext.select();
  } else {
    const newParagraph = $createParagraphNode();
    target.insertAfter(newParagraph);
    newParagraph.select();
  }

  return true;
}

/**
 * Registers keyboard listeners to exit container nodes on consecutive Enter key presses
 * without any backspace handling.
 */
export function registerContainerEnterShortcuts<T extends ElementNode>(
  editor: LexicalEditor,
  options: ContainerEnterOptions<T>,
): () => void {
  let enterCount = 0;
  let lastTargetKey: NodeKey | null = null;
  const countToExit = options.enterCountToExit ?? 2;

  return mergeRegister(
    // Track non-Enter key presses to reset consecutive enter counter
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event: KeyboardEvent) => {
        if (event.key !== "Enter" && !IGNORED_KEYS.has(event.key)) {
          enterCount = 0;
        }
        return false;
      },
      COMMAND_PRIORITY_HIGH,
    ),

    // Clicking resets the consecutive enter counter
    editor.registerCommand(
      CLICK_COMMAND,
      () => {
        enterCount = 0;
        return false;
      },
      COMMAND_PRIORITY_HIGH,
    ),

    // Blur resets the consecutive enter counter
    editor.registerCommand(
      BLUR_COMMAND,
      () => {
        enterCount = 0;
        return false;
      },
      COMMAND_PRIORITY_HIGH,
    ),

    // Handle Enter at the end of container
    editor.registerCommand(
      KEY_ENTER_COMMAND,
      (event) => {
        if (event?.shiftKey || event?.isComposing) {
          enterCount = 0;
          return false;
        }

        const selection = $getSelection();
        if (!$isRangeSelection(selection) || !selection.isCollapsed()) {
          enterCount = 0;
          return false;
        }

        const anchorNode = selection.anchor.getNode();
        const container = $findMatchingParentContainer(anchorNode, options.isTargetNode);
        if (!container) {
          enterCount = 0;
          return false;
        }

        const lastChild = container.getLastChild();
        const isAtLastChild =
          !lastChild || anchorNode.getKey() === lastChild.getKey() || isDescendantOf(anchorNode, lastChild);

        const isAtLast =
          isAtLastChild && (!lastChild || !$isElementNode(lastChild) || $isSelectionAtEndOfNode(selection, lastChild));

        if (!isAtLast) {
          enterCount = 0;
          return false;
        }

        const currentContainerKey = container.getKey();
        if (lastTargetKey !== currentContainerKey) {
          enterCount = 0;
          lastTargetKey = currentContainerKey;
        }

        enterCount += 1;

        if (enterCount < countToExit) {
          return false;
        }

        // Target enter count reached at the end of the container!
        enterCount = 0;
        lastTargetKey = null;
        event?.preventDefault();

        if (options.onExit) {
          return options.onExit(container, editor);
        }

        return $exitContainerNode(container);
      },
      COMMAND_PRIORITY_HIGH,
    ),
  );
}

/**
 * Registers keyboard listeners for container nodes (e.g. Callout, Expand).
 * 1. Backspace in an empty container deletes the container itself.
 * 2. Pressing Enter at the end of the container exits the container.
 */
export function registerContainerKeyboardShortcuts<T extends ElementNode>(
  editor: LexicalEditor,
  options: ContainerKeyboardOptions<T>,
): () => void {
  return mergeRegister(
    registerContainerEnterShortcuts(editor, options),

    // Handle Backspace in empty container
    editor.registerCommand(
      KEY_BACKSPACE_COMMAND,
      (event) => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection) || !selection.isCollapsed()) {
          return false;
        }

        const anchorNode = selection.anchor.getNode();
        const container = $findMatchingParentContainer(anchorNode, options.isTargetNode);
        if (!container) {
          return false;
        }

        const isEmpty = options.isNodeEmpty ? options.isNodeEmpty(container) : $isContainerNodeEmpty(container);

        if (!isEmpty) {
          return false;
        }

        event?.preventDefault();

        if (options.onDelete) {
          return options.onDelete(container, editor);
        }

        return $deleteContainerNode(container);
      },
      COMMAND_PRIORITY_HIGH,
    ),
  );
}
