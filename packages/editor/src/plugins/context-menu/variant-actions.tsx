import { Button } from "@pagewrite/ui/components/ui/button";
import type { LexicalNode } from "lexical";
import { Copy, Trash2 } from "lucide-react";
import { VARIANT_SUPPORTED_NODE_TYPES } from "./../variants/component";
import { VariantSelector } from "./../variants/selector";
import { useLexicalNodePath } from "./useLexicalNodePath";

interface BlockActionsProps {
  node: LexicalNode;
  onCopy?: () => void;
  onDelete?: () => void;
}

function findAllVariantSupportedNodesInPath(path: LexicalNode[]): Array<{ node: LexicalNode; nodeType: string }> {
  const supportedNodes: Array<{ node: LexicalNode; nodeType: string }> = [];

  // Traverse the path from the node up to root
  for (const pathNode of path) {
    const nodeType = pathNode.getType();
    if (nodeType in VARIANT_SUPPORTED_NODE_TYPES) {
      supportedNodes.push({ node: pathNode, nodeType });
    }
  }

  return supportedNodes;
}

export function BlockActions({ node, onCopy, onDelete }: BlockActionsProps) {
  const path = useLexicalNodePath(node);

  const variantSupportedNodes = findAllVariantSupportedNodesInPath(path);
  const supportsVariants = variantSupportedNodes.length > 0;

  const handleContainerClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleButtonClick = (e: React.MouseEvent, action?: () => void) => {
    e.preventDefault();
    e.stopPropagation();
    action?.();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: variant-plugin
    <div className="space-y-2" onClick={handleContainerClick} onMouseDown={handleContainerClick}>
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start"
        onClick={(e) => handleButtonClick(e, onCopy)}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Copy className="h-4 w-4 mr-2" />
        Copy
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start"
        onClick={(e) => handleButtonClick(e, onDelete)}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Trash2 className="h-4 w-4 mr-2" />
        Delete
      </Button>

      {supportsVariants && <VariantSelector nodes={variantSupportedNodes} />}
    </div>
  );
}
