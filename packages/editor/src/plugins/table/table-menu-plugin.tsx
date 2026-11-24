import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalEditable } from "@lexical/react/useLexicalEditable";
import {
  $deleteTableColumnAtSelection,
  $deleteTableRowAtSelection,
  $insertTableColumnAtSelection,
  $insertTableRowAtSelection,
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  $moveTableColumn,
} from "@lexical/table";
import { calculateZoomLevel } from "@lexical/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@pagewrite/ui/components/ui/dropdown-menu";
import { $getNearestNodeFromDOMNode, $getNodeByKey, SKIP_SCROLL_INTO_VIEW_TAG } from "lexical";
import { ChevronDown, GripHorizontal, GripVertical, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { TABLE_COLUMN_DEFAULT_WIDTH_PX, TABLE_COLUMN_MIN_WIDTH_PX, scrollTableLeft } from "./plugin";

type ColumnHoverState = {
  tableKey: string;
  colIndex: number;
  left: number;
  width: number;
  top: number;
};

type RowHoverState = {
  tableKey: string;
  rowIndex: number;
  top: number;
  height: number;
  left: number;
};

type DropIndicatorState = {
  type: "column" | "row";
  left: number;
  top: number;
  width: number;
  height: number;
  targetIndex: number;
};

type ResizerHoverState = {
  tableKey: string;
  tableEl: HTMLTableElement;
  colIndex: number;
  dividerX: number;
  top: number;
  height: number;
};

type ResizingState = {
  tableKey: string;
  tableEl: HTMLTableElement;
  colIndex: number;
  startX: number;
  startWidth: number;
  currentX: number;
  currentWidth: number;
  top: number;
  height: number;
};

export function TableMenuPlugin() {
  const [editor] = useLexicalComposerContext();
  const isEditable = useLexicalEditable();
  const [hoveredCol, setHoveredCol] = useState<ColumnHoverState | null>(null);
  const [hoveredRow, setHoveredRow] = useState<RowHoverState | null>(null);
  const [isColMenuOpen, setIsColMenuOpen] = useState(false);
  const [isRowMenuOpen, setIsRowMenuOpen] = useState(false);

  const [dragSourceIndex, setDragSourceIndex] = useState<number | null>(null);
  const [dragType, setDragType] = useState<"column" | "row" | null>(null);
  const [dropIndicator, setDropIndicator] = useState<DropIndicatorState | null>(null);

  const [hoveredResizer, setHoveredResizer] = useState<ResizerHoverState | null>(null);
  const [resizingState, setResizingState] = useState<ResizingState | null>(null);

  const isColMenuOpenRef = useRef(false);
  isColMenuOpenRef.current = isColMenuOpen;
  const isRowMenuOpenRef = useRef(false);
  isRowMenuOpenRef.current = isRowMenuOpen;

  const dragTypeRef = useRef<"column" | "row" | null>(null);
  dragTypeRef.current = dragType;

  const hoveredColRef = useRef<ColumnHoverState | null>(null);
  hoveredColRef.current = hoveredCol;
  const hoveredRowRef = useRef<RowHoverState | null>(null);
  hoveredRowRef.current = hoveredRow;

  const hoveredResizerRef = useRef<ResizerHoverState | null>(null);
  hoveredResizerRef.current = hoveredResizer;

  const resizingStateRef = useRef<ResizingState | null>(null);
  resizingStateRef.current = resizingState;

  const dragSourceIndexRef = useRef<number | null>(null);
  dragSourceIndexRef.current = dragSourceIndex;

  const activeTableKeyRef = useRef<string | null>(null);
  if (hoveredCol) activeTableKeyRef.current = hoveredCol.tableKey;
  if (hoveredResizer) activeTableKeyRef.current = hoveredResizer.tableKey;
  if (resizingState) activeTableKeyRef.current = resizingState.tableKey;

  // Track mouse movement to display Column handle (top row), Row Plus button (first col), and Column Resizer
  const handleMouseMove = useCallback(
    (event: MouseEvent) => {
      if (
        !isEditable ||
        isColMenuOpenRef.current ||
        isRowMenuOpenRef.current ||
        dragSourceIndexRef.current !== null ||
        resizingStateRef.current !== null
      )
        return;

      const target = event.target as HTMLElement | null;
      if (!target) return;

      if (
        target.closest(
          "[data-slot='dropdown-menu-content'], [data-radix-popper-content-wrapper], [data-table-grip-overlay='true'], [data-table-resizer='true'], [data-element-popover-overlay-trigger='true']",
        )
      ) {
        return;
      }

      const cell = target.closest("th, td") as HTMLTableCellElement | null;
      if (!cell) {
        const mouseX = event.clientX;
        const mouseY = event.clientY;

        if (hoveredColRef.current) {
          const { left, top, width } = hoveredColRef.current;
          const isNearColHandle =
            mouseX >= left - 15 && mouseX <= left + width + 15 && mouseY >= top - 20 && mouseY <= top + 40;
          if (isNearColHandle) return;
        }

        if (hoveredRowRef.current) {
          const { left, top, height } = hoveredRowRef.current;
          const isNearRowBtn =
            mouseX >= left - 55 && mouseX <= left + 45 && mouseY >= top - 15 && mouseY <= top + height + 15;
          if (isNearRowBtn) return;
        }

        if (hoveredResizerRef.current) {
          const { dividerX, top, height } = hoveredResizerRef.current;
          const isNearResizer =
            mouseX >= dividerX - 10 && mouseX <= dividerX + 10 && mouseY >= top - 10 && mouseY <= top + height + 10;
          if (isNearResizer) return;
        }

        if (!isColMenuOpenRef.current) setHoveredCol(null);
        if (!isRowMenuOpenRef.current) setHoveredRow(null);
        setHoveredResizer(null);
        return;
      }

      const row = cell.parentElement as HTMLTableRowElement | null;
      if (!row) return;

      const tableEl = row.closest("table") as HTMLTableElement | null;
      if (!tableEl) return;

      editor.read(() => {
        const node = $getNearestNodeFromDOMNode(tableEl);
        if (!node || !$isTableNode(node)) return;

        const trElements = Array.from(tableEl.querySelectorAll("tr"));
        const rowIndex = trElements.indexOf(row);
        const colIndex = Array.from(row.children).indexOf(cell);

        const cellRect = cell.getBoundingClientRect();
        const rowRect = row.getBoundingClientRect();
        const tableRect = tableEl.getBoundingClientRect();

        // 1. Column Controls (Grip Handle + Plus Button): Hover top row cells (rowIndex === 0)
        if (rowIndex === 0 && !isColMenuOpenRef.current) {
          setHoveredCol({
            tableKey: node.getKey(),
            colIndex,
            left: cellRect.left,
            width: cellRect.width,
            top: tableRect.top - 24,
          });
        } else if (!isColMenuOpenRef.current) {
          setHoveredCol(null);
        }

        // 2. Row Controls (Plus Button Only): Hover first column cells (colIndex === 0)
        if (colIndex === 0 && !isRowMenuOpenRef.current) {
          setHoveredRow({
            tableKey: node.getKey(),
            rowIndex,
            top: rowRect.top,
            height: rowRect.height,
            left: tableRect.left - 28,
          });
        } else if (!isRowMenuOpenRef.current) {
          setHoveredRow(null);
        }

        // 3. Column Resizer: Hover near right border of cell (or left border if colIndex > 0)
        const mouseX = event.clientX;
        const isNearRightBorder = Math.abs(mouseX - cellRect.right) <= 8;
        const isNearLeftBorder = colIndex > 0 && Math.abs(mouseX - cellRect.left) <= 8;

        if (isNearRightBorder) {
          setHoveredResizer({
            tableKey: node.getKey(),
            tableEl,
            colIndex,
            dividerX: cellRect.right,
            top: tableRect.top,
            height: tableRect.height,
          });
        } else if (isNearLeftBorder) {
          setHoveredResizer({
            tableKey: node.getKey(),
            tableEl,
            colIndex: colIndex - 1,
            dividerX: cellRect.left,
            top: tableRect.top,
            height: tableRect.height,
          });
        } else {
          setHoveredResizer(null);
        }
      });
    },
    [editor, isEditable],
  );

  // Global DragOver & Drop listener for Column reordering using $moveTableColumn
  useEffect(() => {
    if (!isEditable) return;

    const handleDragOver = (e: DragEvent) => {
      const sourceIndex = dragSourceIndexRef.current;
      const dragType = dragTypeRef.current;
      if (sourceIndex === null || dragType === null) return;

      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = "move";
      }

      const target = e.target as HTMLElement | null;
      if (!target) return;

      const cell = target.closest("th, td") as HTMLTableCellElement | null;
      if (!cell) return;

      const row = cell.parentElement as HTMLTableRowElement | null;
      if (!row) return;

      const tableEl = row.closest("table") as HTMLTableElement | null;
      if (!tableEl) return;

      if (dragType === "column") {
        const colIndex = Array.from(row.children).indexOf(cell);
        if (colIndex === -1) return;

        const cellRect = cell.getBoundingClientRect();
        const tableRect = tableEl.getBoundingClientRect();
        const isRightHalf = e.clientX > cellRect.left + cellRect.width / 2;
        const indicatorLeft = isRightHalf ? cellRect.right : cellRect.left;
        const targetIndex = isRightHalf ? colIndex + 1 : colIndex;

        setDropIndicator({
          type: "column",
          left: indicatorLeft,
          top: tableRect.top,
          width: 3,
          height: tableRect.height,
          targetIndex,
        });
      } else if (dragType === "row") {
        const trElements = Array.from(tableEl.querySelectorAll("tr"));
        const rowIndex = trElements.indexOf(row);
        if (rowIndex === -1) return;

        const rowRect = row.getBoundingClientRect();
        const tableRect = tableEl.getBoundingClientRect();
        const isBottomHalf = e.clientY > rowRect.top + rowRect.height / 2;
        const indicatorTop = isBottomHalf ? rowRect.bottom : rowRect.top;
        const targetIndex = isBottomHalf ? rowIndex + 1 : rowIndex;

        setDropIndicator({
          type: "row",
          left: tableRect.left,
          top: indicatorTop,
          width: tableRect.width,
          height: 3,
          targetIndex,
        });
      }
    };

    const handleDragEnd = () => {
      setDragSourceIndex(null);
      setDragType(null);
      setDropIndicator(null);
      setHoveredCol(null);
      setHoveredRow(null);
      setHoveredResizer(null);
    };

    const handleDrop = (e: DragEvent) => {
      const sourceIndex = dragSourceIndexRef.current;
      const dragType = dragTypeRef.current;
      if (sourceIndex === null || !activeTableKeyRef.current || dragType === null) return;

      e.preventDefault();
      const tableKey = activeTableKeyRef.current;
      const targetIndex: number | null = dropIndicator?.targetIndex ?? null;

      if (targetIndex !== null) {
        if (dragType === "column") {
          let finalIndex = targetIndex;
          if (sourceIndex < finalIndex) finalIndex -= 1;
          if (sourceIndex !== finalIndex) {
            editor.update(() => {
              const tableNode = $getNodeByKey(tableKey);
              if ($isTableNode(tableNode)) {
                $moveTableColumn(tableNode, sourceIndex, finalIndex);
              }
            });
          }
        } else if (dragType === "row") {
          if (targetIndex !== sourceIndex && targetIndex !== sourceIndex + 1) {
            editor.update(() => {
              const tableNode = $getNodeByKey(tableKey);
              if ($isTableNode(tableNode)) {
                const rows = tableNode.getChildren();
                const sourceRow = rows[sourceIndex];
                if (sourceRow && $isTableRowNode(sourceRow)) {
                  if (targetIndex >= rows.length) {
                    tableNode.append(sourceRow);
                  } else {
                    const targetRow = rows[targetIndex];
                    if (targetRow && $isTableRowNode(targetRow)) {
                      targetRow.insertBefore(sourceRow);
                    }
                  }
                }
              }
            });
          }
        }
      }

      handleDragEnd();
    };

    const handleScroll = () => {
      if (isColMenuOpenRef.current || isRowMenuOpenRef.current) return;

      if (dragSourceIndexRef.current === null && resizingStateRef.current === null) {
        setHoveredCol(null);
        setHoveredRow(null);
        setHoveredResizer(null);
      }
      setDropIndicator(null);
    };

    const handleMouseLeave = () => {
      if (dragSourceIndexRef.current === null && resizingStateRef.current === null) {
        setHoveredCol(null);
        setHoveredRow(null);
        setHoveredResizer(null);
      }
      setDropIndicator(null);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("dragover", handleDragOver);
    document.addEventListener("drop", handleDrop);
    document.addEventListener("dragend", handleDragEnd);
    document.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("dragover", handleDragOver);
      document.removeEventListener("drop", handleDrop);
      document.removeEventListener("dragend", handleDragEnd);
      document.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("scroll", handleScroll, true);
    };
  });

  const handleResizeStart = (e: React.MouseEvent, resizer: ResizerHoverState) => {
    e.preventDefault();
    e.stopPropagation();

    let initialWidth = TABLE_COLUMN_DEFAULT_WIDTH_PX;
    editor.read(() => {
      const tableNode = $getNodeByKey(resizer.tableKey);
      if ($isTableNode(tableNode)) {
        const colWidths = tableNode.getColWidths();
        const customColWidth = colWidths ? colWidths[resizer.colIndex] : undefined;
        if (customColWidth !== undefined) {
          initialWidth = customColWidth;
        } else {
          const rows = resizer.tableEl.querySelectorAll("tr");
          const firstRow = rows[0];
          const cell = firstRow ? firstRow.children[resizer.colIndex] : undefined;
          if (cell) {
            initialWidth = Math.round(cell.getBoundingClientRect().width);
          }
        }
      }
    });

    setResizingState({
      tableKey: resizer.tableKey,
      tableEl: resizer.tableEl,
      colIndex: resizer.colIndex,
      startX: e.clientX,
      startWidth: initialWidth,
      currentX: e.clientX,
      currentWidth: initialWidth,
      top: resizer.top,
      height: resizer.height,
    });
  };

  // Global drag listener for column resizing
  useEffect(() => {
    if (!resizingState || !isEditable) return;

    const zoom = calculateZoomLevel(resizingState.tableEl);
    const startX = resizingState.startX;
    const startWidth = resizingState.startWidth;

    const handlePointerMove = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const deltaX = (e.clientX - startX) / zoom;
      const newWidth = Math.max(TABLE_COLUMN_MIN_WIDTH_PX, Math.round(startWidth + deltaX));
      const clampedX = startX + (newWidth - startWidth) * zoom;

      setResizingState((prev) =>
        prev
          ? {
              ...prev,
              currentX: clampedX,
              currentWidth: newWidth,
            }
          : null,
      );
    };

    const handlePointerUp = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const state = resizingStateRef.current;
      if (state) {
        const deltaX = (e.clientX - state.startX) / zoom;
        const finalWidth = Math.max(TABLE_COLUMN_MIN_WIDTH_PX, Math.round(state.startWidth + deltaX));

        editor.update(
          () => {
            const tableNode = $getNodeByKey(state.tableKey);
            if ($isTableNode(tableNode)) {
              const numColumns = tableNode.getColumnCount();
              const existingWidths = tableNode.getColWidths();

              let newColWidths: number[];
              if (existingWidths && existingWidths.length === numColumns) {
                newColWidths = [...existingWidths];
              } else {
                newColWidths = [];
                const rows = state.tableEl.querySelectorAll("tr");
                const firstRow = rows[0];
                const firstRowCells = firstRow ? Array.from(firstRow.children) : [];
                for (let i = 0; i < numColumns; i++) {
                  const cell = firstRowCells[i];
                  if (cell) {
                    newColWidths.push(Math.round(cell.getBoundingClientRect().width));
                  } else {
                    newColWidths.push(TABLE_COLUMN_DEFAULT_WIDTH_PX);
                  }
                }
              }

              newColWidths[state.colIndex] = finalWidth;
              tableNode.setColWidths(newColWidths);
            }
          },
          { tag: SKIP_SCROLL_INTO_VIEW_TAG },
        );
      }

      setResizingState(null);
      setHoveredResizer(null);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    window.addEventListener("mousemove", handlePointerMove, true);
    window.addEventListener("mouseup", handlePointerUp, true);

    return () => {
      window.removeEventListener("mousemove", handlePointerMove, true);
      window.removeEventListener("mouseup", handlePointerUp, true);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [resizingState, editor, isEditable]);

  const selectCell = (tableKey: string, rowIndex: number, colIndex: number) => {
    editor.update(() => {
      const tableNode = $getNodeByKey(tableKey);
      if ($isTableNode(tableNode)) {
        const rows = tableNode.getChildren();
        if (rows[rowIndex] && $isTableRowNode(rows[rowIndex])) {
          const cells = rows[rowIndex].getChildren();
          if (cells[colIndex] && $isTableCellNode(cells[colIndex])) {
            cells[colIndex].select();
          }
        }
      }
    });
  };

  const handleInsertColumn = (tableKey: string, colIndex: number, insertAfter: boolean) => {
    selectCell(tableKey, 0, colIndex);
    editor.update(() => {
      $insertTableColumnAtSelection(insertAfter);
    });
    setIsColMenuOpen(false);
    setHoveredCol(null);
  };

  const handleDeleteColumn = (tableKey: string, colIndex: number) => {
    selectCell(tableKey, 0, colIndex);
    editor.update(() => {
      $deleteTableColumnAtSelection();
    });
    setIsColMenuOpen(false);
    setHoveredCol(null);
    requestAnimationFrame(() => {
      scrollTableLeft(editor, tableKey);
    });
  };

  const handleInsertRow = (tableKey: string, rowIndex: number, insertAfter: boolean) => {
    selectCell(tableKey, rowIndex, 0);
    editor.update(() => {
      $insertTableRowAtSelection(insertAfter);
    });
    setIsRowMenuOpen(false);
    setHoveredRow(null);
  };

  const handleDeleteRow = (tableKey: string, rowIndex: number) => {
    selectCell(tableKey, rowIndex, 0);
    editor.update(() => {
      $deleteTableRowAtSelection();
    });
    setIsRowMenuOpen(false);
    setHoveredRow(null);
  };

  if (!isEditable) {
    return null;
  }

  return (
    <>
      {/* VISUAL DROP LINE INDICATOR FOR COLUMN AND ROW DRAGGING */}
      {dropIndicator && (
        <div
          style={{
            position: "fixed",
            top: dropIndicator.type === "row" ? dropIndicator.top - 1 : dropIndicator.top,
            left: dropIndicator.type === "column" ? dropIndicator.left - 1 : dropIndicator.left,
            height: dropIndicator.height,
            width: dropIndicator.width,
            zIndex: 100,
          }}
          className="rounded-full bg-accent-blue shadow-xs"
        />
      )}

      {/* 1. COLUMN CONTROLS (Column Drag Grip Handle + Plus Button) */}
      {hoveredCol && !resizingState && (
        <div
          data-table-grip-overlay="true"
          style={{
            position: "fixed",
            top: hoveredCol.top,
            left: hoveredCol.left + hoveredCol.width / 2 - 20,
            zIndex: 50,
          }}
          className="flex items-center gap-1"
        >
          {/* Column Drag Grip Handle */}
          {/** biome-ignore lint/a11y/noStaticElementInteractions: This is a drag handle */}
          <div
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", `col:${hoveredCol.colIndex}`);
              e.dataTransfer.effectAllowed = "move";
              setDragSourceIndex(hoveredCol.colIndex);
              setDragType("column");
            }}
            className="flex h-6 w-6 cursor-grab items-center justify-center rounded border border-border bg-background text-muted-foreground shadow-2xs transition-all hover:bg-accent hover:text-accent-foreground active:cursor-grabbing"
            title="Drag to move column"
          >
            <GripHorizontal className="h-3.5 w-3.5" />
          </div>

          {/* Column Options Menu */}
          <DropdownMenu
            open={isColMenuOpen}
            onOpenChange={(open) => {
              setIsColMenuOpen(open);
              if (!open) setHoveredCol(null);
            }}
          >
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title="Column options"
                onMouseDown={(e) => e.preventDefault()}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-border bg-background text-muted-foreground shadow-2xs transition-all hover:bg-accent hover:text-accent-foreground"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="center" className="w-46 text-xs">
              <DropdownMenuItem onClick={() => handleInsertColumn(hoveredCol.tableKey, hoveredCol.colIndex, false)}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Insert column left
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleInsertColumn(hoveredCol.tableKey, hoveredCol.colIndex, true)}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Insert column right
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => handleDeleteColumn(hoveredCol.tableKey, hoveredCol.colIndex)}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete column
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      {/* 2. ROW CONTROLS (Plus Button and Row Grip Handle) */}
      {hoveredRow && !resizingState && (
        <div
          data-table-grip-overlay="true"
          style={{
            position: "fixed",
            top: hoveredRow.top + hoveredRow.height / 2 - 12,
            left: hoveredRow.left - 24, // adjust left to make room for 2 items
            zIndex: 50,
            marginTop: hoveredRow.rowIndex === 0 ? 20 : 0,
          }}
          className="flex items-center gap-1"
        >
          {/* Row Options Menu */}
          <DropdownMenu
            open={isRowMenuOpen}
            onOpenChange={(open) => {
              setIsRowMenuOpen(open);
              if (!open) setHoveredRow(null);
            }}
          >
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title="Row options"
                onMouseDown={(e) => e.preventDefault()}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-border bg-background text-muted-foreground shadow-2xs transition-all hover:bg-accent hover:text-accent-foreground"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="left" align="center" className="w-46 text-xs">
              <DropdownMenuItem onClick={() => handleInsertRow(hoveredRow.tableKey, hoveredRow.rowIndex, false)}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Insert row above
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleInsertRow(hoveredRow.tableKey, hoveredRow.rowIndex, true)}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Insert row below
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => handleDeleteRow(hoveredRow.tableKey, hoveredRow.rowIndex)}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete row
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Row Drag Grip Handle */}
          {/** biome-ignore lint/a11y/noStaticElementInteractions: This is a drag handle */}
          <div
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", `row:${hoveredRow.rowIndex}`);
              e.dataTransfer.effectAllowed = "move";
              setDragSourceIndex(hoveredRow.rowIndex);
              setDragType("row");
            }}
            className="flex h-6 w-6 cursor-grab items-center justify-center rounded border border-border bg-background text-muted-foreground shadow-2xs transition-all hover:bg-accent hover:text-accent-foreground active:cursor-grabbing"
            title="Drag to move row"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </div>
        </div>
      )}

      {/* 3. COLUMN RESIZER HOVER HANDLE */}
      {hoveredResizer && !resizingState && (
        /** biome-ignore lint/a11y/noStaticElementInteractions: This is a column resize handle */
        <div
          data-table-resizer="true"
          style={{
            position: "fixed",
            top: hoveredResizer.top,
            left: hoveredResizer.dividerX - 6,
            width: 12,
            height: hoveredResizer.height,
            cursor: "col-resize",
            zIndex: 45,
          }}
          onMouseDown={(e) => handleResizeStart(e, hoveredResizer)}
          className="group flex items-center justify-center"
          title="Drag to resize column"
        >
          <div className="h-full w-[2px] bg-accent-blue/40 transition-colors group-hover:bg-accent-blue" />
        </div>
      )}

      {/* 4. ACTIVE RESIZING GUIDE LINE & TOOLTIP */}
      {resizingState && (
        <div
          style={{
            position: "fixed",
            top: resizingState.top,
            left: resizingState.currentX - 1,
            width: 2,
            height: resizingState.height,
            zIndex: 100,
            pointerEvents: "none",
          }}
          className="bg-accent-blue shadow-xs"
        >
          <div
            style={{
              position: "absolute",
              top: -26,
              left: "50%",
              transform: "translateX(-50%)",
            }}
            className="rounded bg-neutral-900 px-1.5 py-0.5 text-[10px] font-mono text-white shadow select-none"
          >
            {resizingState.currentWidth}px
          </div>
        </div>
      )}
    </>
  );
}
