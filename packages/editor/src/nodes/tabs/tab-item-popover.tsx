import { $getNodeByKey } from "lexical";
import { useEffect, useState } from "react";
import type { ElementPopoverConfig, ElementPopoverRenderProps } from "../../plugins/element-popover/types";
import { $isTabItemNode } from "./tab-item-node";
import { $isTabsContainerNode } from "./tabs-container-node";
import { Trash2 } from "lucide-react";
import { Button } from "@pagewrite/ui/components/ui/button";

function TabItemPopoverContent({ editor, nodeKey, close }: ElementPopoverRenderProps) {
  const [title, setTitle] = useState("Tab");

  useEffect(() => {
    editor.read(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isTabItemNode(node)) {
        setTitle(node.getTitle());
      }
    });
  }, [editor, nodeKey]);

  const handleTitleChange = (nextTitle: string) => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isTabItemNode(node)) {
        node.setTitle(nextTitle);
      }
    });
    setTitle(nextTitle);
  };

  const handleDelete = () => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isTabItemNode(node)) {
        const parent = node.getParent();
        if (parent && $isTabsContainerNode(parent)) {
          const children = parent.getChildren();
          const index = children.indexOf(node);
          node.remove();

          const remainingChildren = parent.getChildren();
          if (remainingChildren.length > 0) {
            const nextIndex = Math.min(index, remainingChildren.length - 1);
            const nextTab = remainingChildren[nextIndex];
            if ($isTabItemNode(nextTab)) {
              parent.setActiveTab(nextTab.getValue());
            }
          } else {
            parent.remove();
          }
        }
      }
    });
    close();
  };

  return (
    <div className="flex flex-col gap-1 p-1">
      <input
        autoFocus
        id={`tab-title-${nodeKey}`}
        name="tab-title"
        type="text"
        className="h-8 w-full rounded-sm border-none bg-accent/30 px-2.5 text-sm focus:bg-accent/50 focus:outline-none focus:ring-1 focus:ring-ring transition-colors"
        value={title}
        onChange={(event) => handleTitleChange(event.target.value)}
        placeholder="Tab title..."
      />
      <Button
        variant="ghost"
        size="sm"
        onClick={handleDelete}
        className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 px-2.5 h-8 font-normal"
      >
        <Trash2 className="mr-2 h-4 w-4" />
        Delete Tab
      </Button>
    </div>
  );
}

export const tabItemElementPopoverConfig: ElementPopoverConfig = {
  nodeType: "tab-item",
  isNode: $isTabItemNode,
  contentClassName: "w-48 p-0",
  renderContent: (props) => <TabItemPopoverContent {...props} />,
};
