import {
  $getRoot,
  $isElementNode,
  type BaseSelection,
  type ElementNode,
  type LexicalNode,
  type SerializedEditorState,
} from "lexical";
import { convertToMDX } from "./toMdast";

export function $getSelectionRootRange(
  selection: BaseSelection,
): { container: ElementNode; startIndex: number; endIndex: number } | null {
  const nodes = selection.getNodes();
  if (nodes.length === 0) return null;

  const first = nodes[0]!;
  const last = nodes[nodes.length - 1]!;

  const lastPath = new Set<string>();
  let curr: LexicalNode | null = last;
  while (curr) {
    lastPath.add(curr.getKey());
    curr = curr.getParent();
  }

  let commonAncestor: LexicalNode | null = first;
  while (commonAncestor) {
    if (lastPath.has(commonAncestor.getKey())) {
      break;
    }
    commonAncestor = commonAncestor.getParent();
  }

  const VALID_CONTAINERS = new Set(["root", "callout-container", "column-item", "tab-item", "expand"]);

  let container = commonAncestor;
  while (container) {
    if (VALID_CONTAINERS.has(container.getType())) {
      break;
    }
    container = container.getParent();
  }

  if (!container || !$isElementNode(container)) {
    container = $getRoot();
  }
  const elementContainer = container as ElementNode;

  const containerChildren = elementContainer.getChildren();
  let minIndex = Infinity;
  let maxIndex = -Infinity;

  for (const node of nodes) {
    let childOfContainer = node;
    while (childOfContainer && childOfContainer.getParent() !== elementContainer) {
      childOfContainer = childOfContainer.getParent()!;
    }
    if (childOfContainer && childOfContainer.getParent() === elementContainer) {
      const idx = containerChildren.findIndex((n: LexicalNode) => n.is(childOfContainer));
      if (idx !== -1) {
        minIndex = Math.min(minIndex, idx);
        maxIndex = Math.max(maxIndex, idx);
      }
    }
  }

  if (minIndex === Infinity) return null;
  return { container: elementContainer, startIndex: minIndex, endIndex: maxIndex };
}

export function $getSelectedTopLevelNodes(selection: BaseSelection): LexicalNode[] {
  const range = $getSelectionRootRange(selection);
  if (!range) return [];
  const { container, startIndex, endIndex } = range;
  return container.getChildren().slice(startIndex, endIndex + 1);
}

export async function $selectionToMdx(
  selection: BaseSelection,
  editorStateJSON: SerializedEditorState,
): Promise<{ mdx: string; nodeKeys: string[]; containerKey: string }> {
  const range = $getSelectionRootRange(selection);
  if (!range) return { mdx: "", nodeKeys: [], containerKey: "" };

  const { container, startIndex, endIndex } = range;

  // Find index path from root to container
  const indexPath: number[] = [];
  let curr = container;
  while (curr?.getParent()) {
    const parent = curr.getParent()!;
    indexPath.unshift(curr.getIndexWithinParent());
    curr = parent;
  }

  // Traverse editorStateJSON using indexPath to find the serialized container
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let serializedContainer: any = editorStateJSON.root;
  for (const idx of indexPath) {
    serializedContainer = serializedContainer.children[idx];
  }

  const containerChildren = container.getChildren();
  const selectedNodes = containerChildren.slice(startIndex, endIndex + 1);

  const serializedNodes = serializedContainer.children.slice(startIndex, endIndex + 1);

  // Sanity check: Ensure the JSON slice exactly matches the live node slice.
  // A mismatch here means the editor state mutated between JSON serialization and selection reading.
  if (selectedNodes.length !== serializedNodes.length) {
    throw new Error(
      `Serialization mismatch: Live node count (${selectedNodes.length}) does not match JSON node count (${serializedNodes.length}).`,
    );
  }

  for (let i = 0; i < selectedNodes.length; i++) {
    const selected = selectedNodes[i];
    const serialized = serializedNodes[i];
    if (selected && serialized && selected.getType() !== serialized.type) {
      throw new Error(
        `Serialization mismatch: Live node type (${selected.getType()}) does not match JSON node type (${serialized.type}) at index ${i}.`,
      );
    }
  }

  const pseudoState = {
    ...editorStateJSON,
    root: {
      ...editorStateJSON.root,
      children: serializedNodes,
    },
  } as unknown as SerializedEditorState;

  const mdx = await convertToMDX(pseudoState);
  return {
    mdx: mdx || "",
    nodeKeys: selectedNodes.map((n) => n.getKey()),
    containerKey: container.getKey(),
  };
}

export function $resolveCurrentRange(container: ElementNode, nodeKeys: string[]) {
  const children = container.getChildren();
  const indices = nodeKeys.map((key) => children.findIndex((n) => n.getKey() === key)).filter((i) => i !== -1);

  if (indices.length === 0) return null;
  return { start: Math.min(...indices), end: Math.max(...indices) };
}
