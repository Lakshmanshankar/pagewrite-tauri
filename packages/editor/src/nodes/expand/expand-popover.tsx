import { DropdownMenuGroup, DropdownMenuItem } from "@pagewrite/ui/components/ui/dropdown-menu";
import { $getNodeByKey } from "lexical";
import { Trash2 } from "lucide-react";
import type { ElementPopoverConfig, ElementPopoverRenderProps } from "../../plugins/element-popover/types";
import { $isExpandNode, type ExpandNode } from "./expand-node";

function ExpandPopoverContent({ editor, nodeKey, close }: ElementPopoverRenderProps) {
  const handleDelete = () => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isExpandNode(node)) {
        node.remove();
      }
    });
    close();
  };

  return (
    <DropdownMenuGroup>
      <DropdownMenuItem
        onSelect={handleDelete}
        className="text-destructive focus:text-destructive focus:bg-destructive/10"
      >
        <Trash2 className="mr-2 h-4 w-4" />
        Delete expand
      </DropdownMenuItem>
    </DropdownMenuGroup>
  );
}

export const expandElementPopoverConfig: ElementPopoverConfig<ExpandNode> = {
  nodeType: "expand",
  isNode: (node): node is ExpandNode => $isExpandNode(node) && node.getOpen(),
  contentClassName: "w-48 p-1",
  type: "dropdown",
  renderContent: (props) => <ExpandPopoverContent {...props} />,
};
