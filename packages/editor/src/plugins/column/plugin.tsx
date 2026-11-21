import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@pagewrite/ui/components/ui/dropdown-menu";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { mergeRegister } from "@lexical/utils";
import {
  $createParagraphNode,
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_EDITOR,
  KEY_BACKSPACE_COMMAND,
  createCommand,
  type LexicalCommand,
} from "lexical";
import { Columns, Trash2, Check } from "lucide-react";
import { useEffect, useState } from "react";
import {
  $createColumnContainerNode,
  $isColumnContainerNode,
  type LayoutTemplate,
} from "../../nodes/column/column-container-node";
import { $createColumnItemNode, $isColumnItemNode, type ColumnItemNode } from "../../nodes/column/column-item-node";
import { registerContainerEnterShortcuts } from "../../utils/container-keyboard";
import type { ElementPopoverConfig, ElementPopoverRenderProps } from "../element-popover/types";

export const INSERT_COLUMN_COMMAND: LexicalCommand<LayoutTemplate> = createCommand("INSERT_COLUMN_COMMAND");

const LAYOUTS: { label: string; value: LayoutTemplate }[] = [
  { label: "2 columns (equal width)", value: "1fr 1fr" },
  { label: "2 columns (25% - 75%)", value: "1fr 3fr" },
  { label: "3 columns (equal width)", value: "1fr 1fr 1fr" },
  { label: "3 columns (25% - 50% - 25%)", value: "1fr 2fr 1fr" },
  { label: "4 columns (equal width)", value: "1fr 1fr 1fr 1fr" },
];

export function ColumnPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return mergeRegister(
      editor.registerCommand(
        INSERT_COLUMN_COMMAND,
        (payload) => {
          const layout = payload;
          const container = $createColumnContainerNode(layout);
          const columnsCount = layout.split(" ").length;

          for (let i = 0; i < columnsCount; i++) {
            const item = $createColumnItemNode();
            const paragraph = $createParagraphNode();
            item.append(paragraph);
            container.append(item);
          }

          const selection = $getSelection();
          if ($isRangeSelection(selection)) {
            selection.insertNodes([container]);
          }

          return true;
        },
        COMMAND_PRIORITY_EDITOR,
      ),

      // When backspace is pressed at the very start of a node that comes right after a
      // ColumnContainerNode, Lexical's default behavior walks into the container, hits the
      // ColumnItemNode shadow-root boundary, selects the whole item and deletes it.
      // Instead we intercept and move the cursor to the end of the last column item.
      editor.registerCommand(
        KEY_BACKSPACE_COMMAND,
        (event) => {
          const selection = $getSelection();
          if (!$isRangeSelection(selection) || !selection.isCollapsed()) {
            return false;
          }

          const anchorNode = selection.anchor.getNode();

          // Walk up to find the direct child of root (top-level node)
          let topNode = anchorNode;
          while (topNode.getParent() !== null && topNode.getParent()?.getParent() !== null) {
            const p = topNode.getParent();
            if (p) topNode = p;
            else break;
          }

          // Confirm cursor is truly at the very start of the top-level node —
          // the anchor must be the first descendant and at offset 0.
          // This avoids false positives when offset=0 but on a non-first text node.
          const firstDescendant = $isElementNode(topNode) ? (topNode.getFirstDescendant() ?? topNode) : topNode;
          const isAtVeryStart = anchorNode.getKey() === firstDescendant.getKey() && selection.anchor.offset === 0;
          if (!isAtVeryStart) {
            return false;
          }

          const prevSibling = topNode.getPreviousSibling();
          if (!$isColumnContainerNode(prevSibling)) {
            return false;
          }

          // Move focus to the end of the last column item's content
          const lastColumn = prevSibling.getLastChild();
          if (lastColumn) {
            event?.preventDefault();
            lastColumn.selectEnd();
            return true;
          }

          return false;
        },
        COMMAND_PRIORITY_HIGH,
      ),

      registerContainerEnterShortcuts(editor, {
        isTargetNode: (node): node is ColumnItemNode => $isColumnItemNode(node),
      }),
    );
  }, [editor]);

  return null;
}

function ColumnPopover({ editor, nodeKey, close }: ElementPopoverRenderProps) {
  const [currentLayout, setCurrentLayout] = useState<LayoutTemplate>("1fr 1fr");

  useEffect(() => {
    editor.read(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isColumnContainerNode(node)) {
        setCurrentLayout(node.getLayout());
      }
    });
  }, [editor, nodeKey]);

  const handleDelete = () => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isColumnContainerNode(node)) {
        node.remove();
      }
    });
    close();
  };

  const handleChangeLayout = (layout: LayoutTemplate) => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isColumnContainerNode(node)) {
        node.setLayout(layout);

        // Handle adding/removing columns if the count changed
        const newColumnsCount = layout.split(" ").length;
        const currentColumnsCount = node.getChildrenSize();

        if (newColumnsCount > currentColumnsCount) {
          for (let i = currentColumnsCount; i < newColumnsCount; i++) {
            const item = $createColumnItemNode();
            const paragraph = $createParagraphNode();
            item.append(paragraph);
            node.append(item);
          }
        } else if (newColumnsCount < currentColumnsCount) {
          const children = node.getChildren();
          for (let i = newColumnsCount; i < currentColumnsCount; i++) {
            children[i]?.remove();
          }
        }
      }
    });
    setCurrentLayout(layout);
  };

  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuItem onSelect={handleDelete}>
          <Trash2 className="mr-2 h-4 w-4" />
          Delete Node
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Columns className="mr-2 h-4 w-4" />
            Change Layout
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-56 p-1">
            {LAYOUTS.map((layoutOption) => (
              <DropdownMenuItem
                key={layoutOption.value}
                onSelect={() => handleChangeLayout(layoutOption.value)}
                className="flex items-center justify-between"
              >
                <span>{layoutOption.label}</span>
                {currentLayout === layoutOption.value && <Check className="h-4 w-4" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuGroup>
    </>
  );
}

export const columnElementPopoverConfig: ElementPopoverConfig = {
  nodeType: "column-container",
  isNode: $isColumnContainerNode,
  contentClassName: "w-48 p-1",
  type: "dropdown",
  renderContent: (props) => <ColumnPopover {...props} />,
};
