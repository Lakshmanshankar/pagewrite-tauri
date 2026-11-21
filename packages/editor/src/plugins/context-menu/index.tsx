import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNodeByKey, type LexicalNode, type NodeKey } from "lexical";
import { ContextMenuComposer } from "./composer";
import { BlockActions } from "./variant-actions";

interface ContextMenuContentProps {
  nodeKey: NodeKey | null;
}

export function ContextMenuActions({ nodeKey }: ContextMenuContentProps) {
  const [editor] = useLexicalComposerContext();
  let node: LexicalNode | null = null;

  editor.getEditorState().read(() => {
    node = nodeKey ? $getNodeByKey(nodeKey) : null;
  });

  if (!node) return null;
  return (
    <div className="p-2 space-y-1">
      <BlockActions node={node} />
    </div>
  );
}

export function ContextMenuPlugin() {
  return <ContextMenuComposer>{(nodeKey) => <ContextMenuActions nodeKey={nodeKey} />}</ContextMenuComposer>;
}
