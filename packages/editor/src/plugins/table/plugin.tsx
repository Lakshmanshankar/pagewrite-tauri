import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { TablePlugin as LexicalTablePlugin } from "@lexical/react/LexicalTablePlugin";
import { TableNode } from "@lexical/table";
import { useEffect } from "react";
import { TableMenuPlugin } from "./table-menu-plugin";

export * from "./table-scroll";

export const TABLE_COLUMN_MIN_WIDTH_PX = 50;
export const TABLE_COLUMN_DEFAULT_WIDTH_PX = 200;
export const TABLE_COLUMN_MAX_WIDTH_PX = 1000;

export type TablePluginProps = {
  hasCellMerge?: boolean;
  hasCellBackgroundColor?: boolean;
  hasHorizontalScroll?: boolean;
};

export function TablePlugin({
  hasCellMerge = false,
  hasCellBackgroundColor = false,
  hasHorizontalScroll = true,
}: TablePluginProps = {}) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return editor.registerNodeTransform(TableNode, (tableNode) => {
      const numColumns = tableNode.getColumnCount();
      if (numColumns === 0) return tableNode;

      const colWidths = tableNode.getColWidths();
      if (colWidths && colWidths.length === numColumns) {
        return tableNode;
      }

      const newWidths = colWidths ? [...colWidths] : [];
      while (newWidths.length < numColumns) {
        newWidths.push(TABLE_COLUMN_DEFAULT_WIDTH_PX);
      }
      if (newWidths.length > numColumns) {
        newWidths.length = numColumns;
      }

      tableNode.setColWidths(newWidths);
      return tableNode;
    });
  }, [editor]);

  return (
    <>
      <LexicalTablePlugin
        hasCellMerge={hasCellMerge}
        hasCellBackgroundColor={hasCellBackgroundColor}
        hasHorizontalScroll={hasHorizontalScroll}
        hasTabHandler={true}
      />
      <TableMenuPlugin />
    </>
  );
}
