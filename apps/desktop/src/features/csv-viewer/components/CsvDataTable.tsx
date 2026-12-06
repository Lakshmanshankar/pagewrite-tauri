import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import * as React from "react";
import type { ColumnMetadata, SortSpec } from "../types.js";

const ROW_HEIGHT = 32;
const OVERSCAN = 12;
const DEFAULT_COL_WIDTH = 160;
const ROW_NUM_WIDTH = 56;

interface CsvDataTableProps {
  readonly columns: readonly ColumnMetadata[];
  readonly rows: readonly unknown[][];
  readonly rowOffset?: number;
  readonly sort?: SortSpec | null;
  readonly onToggleSort?: (column: string) => void;
  readonly columnWidths?: Record<string, number>;
  readonly onColumnResize?: (columnKey: string, width: number) => void;
  readonly isLoading?: boolean;
  readonly emptyMessage?: string;
}

function formatCellValue(value: unknown): { text: string; isNull: boolean; isNumber: boolean } {
  if (value === null || value === undefined) {
    return { text: "NULL", isNull: true, isNumber: false };
  }
  if (typeof value === "number") {
    return { text: String(value), isNull: false, isNumber: true };
  }
  if (typeof value === "boolean") {
    return { text: value ? "true" : "false", isNull: false, isNumber: false };
  }
  if (typeof value === "string") {
    return { text: value, isNull: false, isNumber: false };
  }
  return { text: JSON.stringify(value), isNull: false, isNumber: false };
}

export function CsvDataTable({
  columns,
  rows,
  rowOffset = 0,
  sort,
  onToggleSort,
  columnWidths = {},
  onColumnResize,
  isLoading = false,
  emptyMessage = "No rows to display",
}: CsvDataTableProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = React.useState(0);
  const [viewportHeight, setViewportHeight] = React.useState(500);
  const [localWidths, setLocalWidths] = React.useState<Record<string, number>>({});

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateHeight = () => {
      setViewportHeight(el.clientHeight);
    };
    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const getColWidth = React.useCallback(
    (colName: string) => {
      return columnWidths[colName] ?? localWidths[colName] ?? DEFAULT_COL_WIDTH;
    },
    [columnWidths, localWidths],
  );

  const handleResizeStart = React.useCallback(
    (e: React.MouseEvent, colName: string) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startWidth = getColWidth(colName);

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const nextWidth = Math.max(80, Math.min(600, startWidth + (moveEvent.clientX - startX)));
        if (onColumnResize) {
          onColumnResize(colName, nextWidth);
        } else {
          setLocalWidths((prev) => ({ ...prev, [colName]: nextWidth }));
        }
      };

      const handleMouseUp = () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };

      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [getColWidth, onColumnResize],
  );

  const totalWidth = React.useMemo(() => {
    return ROW_NUM_WIDTH + columns.reduce((sum, col) => sum + getColWidth(col.name), 0);
  }, [columns, getColWidth]);

  const totalHeight = rows.length * ROW_HEIGHT;
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleCount = Math.ceil(viewportHeight / ROW_HEIGHT) + OVERSCAN * 2;
  const endIndex = Math.min(rows.length, startIndex + visibleCount);
  const visibleRows = rows.slice(startIndex, endIndex);
  const topSpacerHeight = startIndex * ROW_HEIGHT;
  const bottomSpacerHeight = Math.max(0, (rows.length - endIndex) * ROW_HEIGHT);

  if (columns.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      className="relative h-full w-full overflow-auto bg-background text-xs select-text"
    >
      <div style={{ minWidth: `${totalWidth}px` }}>
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex border-b border-border bg-muted/80 backdrop-blur-sm">
          <div
            style={{ width: `${ROW_NUM_WIDTH}px` }}
            className="flex shrink-0 items-center justify-center border-r border-border px-2 py-2 font-mono text-[11px] font-medium text-muted-foreground select-none"
          >
            #
          </div>
          {columns.map((col) => {
            const width = getColWidth(col.name);
            const isSorted = sort?.column === col.name;
            return (
              <div
                key={col.name}
                style={{ width: `${width}px` }}
                className="group relative flex shrink-0 items-center justify-between border-r border-border px-2.5 py-1.5 select-none"
              >
                <button
                  type="button"
                  disabled={!onToggleSort}
                  onClick={() => onToggleSort?.(col.name)}
                  className={`flex min-w-0 flex-1 items-center justify-between gap-1 text-left ${
                    onToggleSort ? "cursor-pointer hover:text-foreground" : "cursor-default"
                  }`}
                  title={`${col.name} (${col.dataType})`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-foreground">{col.name}</div>
                    <div className="truncate font-mono text-[10px] text-muted-foreground">
                      {col.dataType}
                    </div>
                  </div>
                  {onToggleSort && (
                    <span className="shrink-0 text-muted-foreground">
                      {isSorted ? (
                        sort.direction === "asc" ? (
                          <ArrowUp className="h-3.5 w-3.5 text-primary" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5 text-primary" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-70" />
                      )}
                    </span>
                  )}
                </button>

                {/* Column Resize Handle */}
                <div
                  onMouseDown={(e) => handleResizeStart(e, col.name)}
                  className="absolute top-0 right-0 bottom-0 w-1.5 cursor-col-resize hover:bg-primary/40"
                  title="Drag to resize column"
                />
              </div>
            );
          })}
        </div>

        {/* Virtualized Rows */}
        {rows.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
            {isLoading ? "Loading rows..." : emptyMessage}
          </div>
        ) : (
          <div style={{ height: `${totalHeight}px` }} className="relative">
            {topSpacerHeight > 0 && <div style={{ height: `${topSpacerHeight}px` }} />}
            {visibleRows.map((row, localIdx) => {
              const absoluteIdx = startIndex + localIdx;
              const displayRowNum = rowOffset + absoluteIdx + 1;
              return (
                <div
                  key={absoluteIdx}
                  style={{ height: `${ROW_HEIGHT}px` }}
                  className={`flex border-b border-border/60 transition-colors hover:bg-muted/40 ${
                    absoluteIdx % 2 === 1 ? "bg-muted/15" : ""
                  }`}
                >
                  <div
                    style={{ width: `${ROW_NUM_WIDTH}px` }}
                    className="flex shrink-0 items-center justify-end border-r border-border/60 bg-muted/20 px-2 font-mono text-[11px] text-muted-foreground select-none"
                  >
                    {displayRowNum}
                  </div>
                  {columns.map((col, colIdx) => {
                    const width = getColWidth(col.name);
                    const cell = formatCellValue(row[colIdx]);
                    return (
                      <div
                        key={col.name}
                        style={{ width: `${width}px` }}
                        className={`flex shrink-0 items-center border-r border-border/60 px-2.5 truncate ${
                          cell.isNumber ? "justify-end font-mono tabular-nums" : ""
                        }`}
                        title={cell.isNull ? "NULL" : cell.text}
                      >
                        {cell.isNull ? (
                          <span className="rounded bg-muted px-1 py-0.5 font-mono text-[10px] italic text-muted-foreground">
                            NULL
                          </span>
                        ) : cell.text === "" ? (
                          <span className="text-[10px] italic text-muted-foreground/50">empty</span>
                        ) : (
                          <span className="truncate">{cell.text}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {bottomSpacerHeight > 0 && <div style={{ height: `${bottomSpacerHeight}px` }} />}
          </div>
        )}
      </div>

      {isLoading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur-[1px]">
          <div className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
            Querying DuckDB...
          </div>
        </div>
      )}
    </div>
  );
}
