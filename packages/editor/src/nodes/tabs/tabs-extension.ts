import {
  $createParagraphNode,
  $createTextNode,
  $getSelection,
  $insertNodes,
  $isElementNode,
  $isRangeSelection,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  KEY_BACKSPACE_COMMAND,
  createCommand,
  defineExtension,
  type LexicalCommand,
} from "lexical";
import { registerContainerEnterShortcuts } from "../../utils/container-keyboard";
import { $createTabItemNode, $isTabItemNode, TabItemNode } from "./tab-item-node";
import { $createTabsContainerNode, $isTabsContainerNode, TabsContainerNode } from "./tabs-container-node";

export const INSERT_TABS_COMMAND: LexicalCommand<void> = createCommand("INSERT_TABS_COMMAND");

export const tabsExtension = defineExtension({
  name: "tabs-extension",
  nodes: [TabsContainerNode, TabItemNode],
  register: (editor) => {
    // Safe mutation listener to mark parent dirty when a TabItem changes
    const removeMutationListener = editor.registerMutationListener(TabItemNode, (mutations) => {
      let needsUpdate = false;
      for (const [, mutation] of mutations) {
        if (mutation === "created" || mutation === "destroyed") {
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        editor.update(() => {
          // We just need to mark all TabsContainers dirty so their updateDOM runs
          const editorState = editor.getEditorState();
          const nodeMap = editorState._nodeMap;
          for (const [, node] of nodeMap) {
            if ($isTabsContainerNode(node)) {
              node.getWritable();
            }
          }
        });
      }
    });

    const removeCommandListener = editor.registerCommand(
      INSERT_TABS_COMMAND,
      () => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          const tabsContainer = $createTabsContainerNode("tab-1");

          const tab1 = $createTabItemNode("Tab 1", "tab-1");
          const p1 = $createParagraphNode().append($createTextNode("Content for tab 1"));
          tab1.append(p1);

          const tab2 = $createTabItemNode("Tab 2", "tab-2");
          const p2 = $createParagraphNode().append($createTextNode("Content for tab 2"));
          tab2.append(p2);

          tabsContainer.append(tab1, tab2);

          $insertNodes([tabsContainer]);
          p1.selectEnd();
        }
        return true;
      },
      COMMAND_PRIORITY_LOW,
    );

    // When backspace is pressed at the very start of a node that comes right after a
    // TabsContainerNode, Lexical's default behavior walks into the container, hits the
    // TabItemNode shadow-root boundary, selects the whole item and deletes it.
    // Instead we intercept and move the cursor to the end of the active tab item's content.
    const removeBackspaceListener = editor.registerCommand(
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
        const firstDescendant = $isElementNode(topNode) ? (topNode.getFirstDescendant() ?? topNode) : topNode;
        const isAtVeryStart = anchorNode.getKey() === firstDescendant.getKey() && selection.anchor.offset === 0;
        if (!isAtVeryStart) {
          return false;
        }

        const prevSibling = topNode.getPreviousSibling();
        if (!$isTabsContainerNode(prevSibling)) {
          return false;
        }

        // Move focus to the end of the active tab item's content.
        // Fall back to the last child if no active tab matches.
        const activeTabValue = prevSibling.getActiveTab();
        const children = prevSibling.getChildren();
        const activeTab = children.find((child) => $isTabItemNode(child) && child.getValue() === activeTabValue);
        const targetTab = activeTab ?? prevSibling.getLastChild();

        if (targetTab) {
          event?.preventDefault();
          targetTab.selectEnd();
          return true;
        }

        return false;
      },
      COMMAND_PRIORITY_HIGH,
    );

    const removeEnterListener = registerContainerEnterShortcuts(editor, {
      isTargetNode: $isTabItemNode,
    });

    return () => {
      removeMutationListener();
      removeCommandListener();
      removeBackspaceListener();
      removeEnterListener();
    };
  },
});
