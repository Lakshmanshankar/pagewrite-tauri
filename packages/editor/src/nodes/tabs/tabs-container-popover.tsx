import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator } from "@pagewrite/ui/components/ui/dropdown-menu";
import { $createParagraphNode, $createTextNode, $getNodeByKey } from "lexical";
import { Plus, Trash2 } from "lucide-react";
import type { ElementPopoverConfig, ElementPopoverRenderProps } from "../../plugins/element-popover/types";
import { $createTabItemNode } from "./tab-item-node";
import { $isTabsContainerNode } from "./tabs-container-node";

function TabsContainerPopover({ editor, nodeKey, close }: ElementPopoverRenderProps) {
  const handleDeleteAll = () => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isTabsContainerNode(node)) {
        node.remove();
      }
    });
    close();
  };

  const handleAddTab = () => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isTabsContainerNode(node)) {
        const tabCount = node.getChildrenSize() + 1;
        const newValue = `tab-${Date.now()}`;
        const newTab = $createTabItemNode(`Tab ${tabCount}`, newValue);
        const paragraph = $createParagraphNode().append($createTextNode(""));
        newTab.append(paragraph);
        node.append(newTab);
        node.setActiveTab(newValue);
      }
    });
    close();
  };

  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuItem onSelect={handleAddTab}>
          <Plus className="mr-2 h-4 w-4" />
          Add tab
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={handleDeleteAll}
          className="text-destructive focus:text-destructive focus:bg-destructive/10"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete all tabs
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <div className="px-2 py-1.5 text-[10.5px] leading-tight text-muted-foreground">
        Double click active tab to rename or delete it.
      </div>
    </>
  );
}

export const tabsContainerElementPopoverConfig: ElementPopoverConfig = {
  nodeType: "tabs-container",
  isNode: $isTabsContainerNode,
  contentClassName: "w-52 p-1",
  type: "dropdown",
  renderContent: (props) => <TabsContainerPopover {...props} />,
};
