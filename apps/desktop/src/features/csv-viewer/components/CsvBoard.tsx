import { Badge, Button, Input } from "@pagewrite/ui";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Database,
  FileSpreadsheet,
  Filter,
  FolderOpen,
  Play,
  Table2,
  X,
} from "lucide-react";
import * as React from "react";
import { useSqlStore } from "../../sql-workspace/hooks/sql-store.js";
import { useLayoutStore } from "../../workspace/layout-store.js";
import { useCsvStore } from "../hooks/csv-store.js";
import { useCsvViewer } from "../hooks/useCsvViewer.js";
import type { FilterOperator } from "../types.js";
import { CsvDataTable } from "./CsvDataTable.js";

const FILTER_OPERATORS: { value: FilterOperator; label: string; needsValue: boolean }[] = [
  { value: "contains", label: "contains", needsValue: true },
  { value: "equals", label: "=", needsValue: true },
  { value: "notEquals", label: "!=", needsValue: true },
  { value: "greaterThan", label: ">", needsValue: true },
  { value: "lessThan", label: "<", needsValue: true },
  { value: "isNull", label: "is null", needsValue: false },
  { value: "isNotNull", label: "is not null", needsValue: false },
];

export function CsvBoard() {
  const { setActiveBoard } = useLayoutStore();
  const { setQuery: setSqlQuery } = useSqlStore();
  const {
    datasets,
    activeDataset,
    activeDatasetId,
    setActiveDatasetId,
    isOpening,
    error,
    queryResult,
    isLoadingRows,
    isFetchingRows,
    openCsvPicker,
    closeDataset,
  } = useCsvViewer();

  const {
    pageIndex,
    pageSize,
    sort,
    filters,
    columnWidths,
    showSchema,
    setPageIndex,
    setPageSize,
    toggleSort,
    addFilter,
    removeFilter,
    clearFilters,
    setColumnWidth,
    setShowSchema,
    setError,
  } = useCsvStore();

  const [filterCol, setFilterCol] = React.useState<string>("");
  const [filterOp, setFilterOp] = React.useState<FilterOperator>("contains");
  const [filterVal, setFilterVal] = React.useState<string>("");

  React.useEffect(() => {
    if (activeDataset && activeDataset.columns.length > 0) {
      const firstCol = activeDataset.columns[0]?.name ?? "";
      setFilterCol((prev) =>
        activeDataset.columns.some((c) => c.name === prev) ? prev : firstCol,
      );
    } else {
      setFilterCol("");
    }
  }, [activeDataset]);

  const selectedOpMeta = FILTER_OPERATORS.find((o) => o.value === filterOp) ?? FILTER_OPERATORS[0]!;

  const handleAddFilter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!filterCol) return;
    if (selectedOpMeta.needsValue && filterVal.trim() === "") return;
    addFilter({
      column: filterCol,
      operator: filterOp,
      value: selectedOpMeta.needsValue ? filterVal : undefined,
    });
    setFilterVal("");
  };

  const handleOpenInSql = () => {
    if (!activeDataset) return;
    setSqlQuery(`SELECT *\nFROM ${activeDataset.tableName}\nLIMIT 100;`);
    setActiveBoard("sql");
  };

  const totalRows = queryResult?.totalRows ?? activeDataset?.rowCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const startRow = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const endRow = Math.min(totalRows, pageIndex * pageSize + (queryResult?.rowCount ?? 0));

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-background">
      {/* Top Dataset Bar */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border bg-muted/20 px-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          <Button
            variant="default"
            size="sm"
            onClick={() => void openCsvPicker()}
            disabled={isOpening}
            className="h-7 shrink-0 gap-1.5 text-xs"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            {isOpening ? "Opening..." : "Open CSV"}
          </Button>

          {datasets.length > 0 && <div className="h-4 w-px shrink-0 bg-border" />}

          <div className="flex items-center gap-1 overflow-x-auto">
            {datasets.map((ds) => {
              const isActive = ds.id === activeDatasetId;
              return (
                <div
                  key={ds.id}
                  onClick={() => setActiveDatasetId(ds.id)}
                  className={`group flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    isActive
                      ? "border-primary/40 bg-background font-medium text-foreground shadow-xs"
                      : "border-transparent bg-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                  title={`${ds.filePath} (table: ${ds.tableName})`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="max-w-[140px] truncate">{ds.fileName}</span>
                  <span className="rounded bg-muted px-1 font-mono text-[10px] text-muted-foreground">
                    {ds.tableName}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void closeDataset(ds.id);
                    }}
                    className="ml-0.5 rounded p-0.5 opacity-60 transition-opacity hover:bg-muted hover:text-destructive hover:opacity-100"
                    title="Close dataset"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {activeDataset && (
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant={showSchema ? "secondary" : "outline"}
              size="sm"
              onClick={() => setShowSchema(!showSchema)}
              className="h-7 gap-1.5 text-xs"
            >
              <Table2 className="h-3.5 w-3.5" />
              Schema ({activeDataset.columns.length})
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleOpenInSql}
              className="h-7 gap-1.5 text-xs"
            >
              <Play className="h-3.5 w-3.5" />
              Query in SQL
            </Button>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded p-0.5 hover:bg-destructive/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Empty State */}
      {!activeDataset ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted/40">
            <Database className="h-7 w-7 text-muted-foreground" />
          </div>
          <div className="max-w-md space-y-1.5">
            <h2 className="text-base font-semibold text-foreground">DuckDB CSV Analytics</h2>
            <p className="text-xs text-muted-foreground">
              Open any local CSV file to inspect its schema, sort and filter millions of rows locally,
              and run analytical SQL queries without modifying the original file.
            </p>
          </div>
          <Button onClick={() => void openCsvPicker()} disabled={isOpening} className="gap-2">
            <FolderOpen className="h-4 w-4" />
            Open CSV File
          </Button>
        </div>
      ) : (
        <>
          {/* Filter & Metadata Bar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
            <form onSubmit={handleAddFilter} className="flex flex-wrap items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                value={filterCol}
                onChange={(e) => setFilterCol(e.target.value)}
                className="h-7 rounded border border-input bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {activeDataset.columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={filterOp}
                onChange={(e) => setFilterOp(e.target.value as FilterOperator)}
                className="h-7 rounded border border-input bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {FILTER_OPERATORS.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>

              {selectedOpMeta.needsValue && (
                <Input
                  value={filterVal}
                  onChange={(e) => setFilterVal(e.target.value)}
                  placeholder="Value..."
                  className="h-7 w-40 text-xs"
                />
              )}

              <Button type="submit" variant="secondary" size="sm" className="h-7 px-2.5 text-xs">
                Add Filter
              </Button>
            </form>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" className="font-mono text-[11px]">
                {activeDataset.tableName}
              </Badge>
              <span>
                {totalRows.toLocaleString()} {filters.length > 0 ? "matching " : ""}rows
              </span>
              <span>·</span>
              <span>{activeDataset.columns.length} cols</span>
              {queryResult && (
                <>
                  <span>·</span>
                  <span className="font-mono text-[11px]">{queryResult.executionTimeMs} ms</span>
                </>
              )}
            </div>
          </div>

          {/* Active Filters */}
          {filters.length > 0 && (
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border bg-muted/20 px-3 py-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">Active filters:</span>
              {filters.map((f, idx) => (
                <span
                  key={`${f.column}-${f.operator}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[11px]"
                >
                  <span className="font-medium">{f.column}</span>
                  <span className="text-muted-foreground">{f.operator}</span>
                  {f.value !== undefined && <span className="font-mono">"{f.value}"</span>}
                  <button
                    type="button"
                    onClick={() => removeFilter(idx)}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-muted hover:text-destructive"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearFilters}
                className="text-[11px] text-muted-foreground underline hover:text-foreground"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Optional Schema Drawer */}
          {showSchema && (
            <div className="max-h-44 shrink-0 overflow-auto border-b border-border bg-muted/15 px-3 py-2">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Inferred Schema ({activeDataset.tableName})
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {activeDataset.columns.map((col) => (
                  <div
                    key={col.name}
                    className="flex flex-col rounded border border-border bg-background px-2 py-1"
                  >
                    <span className="truncate text-xs font-medium text-foreground" title={col.name}>
                      {col.name}
                    </span>
                    <span className="truncate font-mono text-[10px] text-muted-foreground">
                      {col.dataType} {col.nullable ? "· NULL" : "· NOT NULL"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Spreadsheet Table */}
          <div className="min-h-0 flex-1">
            <CsvDataTable
              columns={queryResult?.columns ?? activeDataset.columns}
              rows={queryResult?.rows ?? []}
              rowOffset={pageIndex * pageSize}
              sort={sort}
              onToggleSort={toggleSort}
              columnWidths={columnWidths}
              onColumnResize={setColumnWidth}
              isLoading={isLoadingRows || isFetchingRows}
              emptyMessage={
                filters.length > 0 ? "No rows match the active filters" : "CSV file is empty"
              }
            />
          </div>

          {/* Pagination Footer */}
          <div className="flex h-9 shrink-0 items-center justify-between border-t border-border bg-muted/20 px-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>Rows per page:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="h-6 rounded border border-input bg-background px-1.5 text-xs text-foreground"
              >
                {[50, 100, 250, 500].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3">
              <span>
                {startRow.toLocaleString()}–{endRow.toLocaleString()} of {totalRows.toLocaleString()}
              </span>
              <div className="flex items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="iconSm"
                  onClick={() => setPageIndex(0)}
                  disabled={pageIndex === 0}
                  className="h-6 w-6"
                  title="First page"
                >
                  <ChevronsLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="iconSm"
                  onClick={() => setPageIndex(pageIndex - 1)}
                  disabled={pageIndex === 0}
                  className="h-6 w-6"
                  title="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <span className="px-1.5 font-mono text-[11px]">
                  {pageIndex + 1} / {totalPages}
                </span>
                <Button
                  variant="ghost"
                  size="iconSm"
                  onClick={() => setPageIndex(pageIndex + 1)}
                  disabled={pageIndex + 1 >= totalPages}
                  className="h-6 w-6"
                  title="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="iconSm"
                  onClick={() => setPageIndex(totalPages - 1)}
                  disabled={pageIndex + 1 >= totalPages}
                  className="h-6 w-6"
                  title="Last page"
                >
                  <ChevronsRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
