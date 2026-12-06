import { Badge, Button, Input } from "@pagewrite/ui";
import {
  AlertCircle,
  Bookmark,
  BookmarkPlus,
  Clock,
  Database,
  Download,
  History,
  Play,
  Square,
  Table2,
  Trash2,
  X,
} from "lucide-react";
import * as React from "react";
import { CsvDataTable } from "../../csv-viewer/components/CsvDataTable.js";
import { useCsvViewer } from "../../csv-viewer/hooks/useCsvViewer.js";
import { useSqlWorkspace } from "../hooks/useSqlWorkspace.js";
import { SqlCodeEditor } from "./SqlCodeEditor.js";

type SideTab = "tables" | "history" | "saved";

export function SqlBoard() {
  const { datasets, openCsvPicker } = useCsvViewer();
  const {
    query,
    setQuery,
    maxRows,
    setMaxRows,
    isExecuting,
    isExporting,
    result,
    error,
    history,
    savedQueries,
    runQuery,
    cancelActiveQuery,
    exportResultsCsv,
    clearHistory,
    saveQuery,
    deleteSavedQuery,
    setError,
  } = useSqlWorkspace();

  const [sideTab, setSideTab] = React.useState<SideTab>("tables");
  const [saveName, setSaveName] = React.useState("");
  const [isSaveOpen, setIsSaveOpen] = React.useState(false);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveName.trim() || !query.trim()) return;
    saveQuery(saveName, query);
    setSaveName("");
    setIsSaveOpen(false);
    setSideTab("saved");
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-background">
      {/* Left Side Panel: Datasets / History / Saved Queries */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-border bg-muted/15">
        <div className="flex border-b border-border">
          <button
            type="button"
            onClick={() => setSideTab("tables")}
            className={`flex flex-1 items-center justify-center gap-1 py-2 text-xs font-medium transition-colors ${
              sideTab === "tables"
                ? "border-b-2 border-primary bg-background text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Tables ({datasets.length})
          </button>
          <button
            type="button"
            onClick={() => setSideTab("history")}
            className={`flex flex-1 items-center justify-center gap-1 py-2 text-xs font-medium transition-colors ${
              sideTab === "history"
                ? "border-b-2 border-primary bg-background text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            History
          </button>
          <button
            type="button"
            onClick={() => setSideTab("saved")}
            className={`flex flex-1 items-center justify-center gap-1 py-2 text-xs font-medium transition-colors ${
              sideTab === "saved"
                ? "border-b-2 border-primary bg-background text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved
          </button>
        </div>

        <div className="flex-1 overflow-auto p-2">
          {sideTab === "tables" && (
            <div className="space-y-2">
              {datasets.length === 0 ? (
                <div className="space-y-2 rounded-md border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                  <Database className="mx-auto h-5 w-5 opacity-60" />
                  <p>No CSV datasets registered yet.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void openCsvPicker()}
                    className="h-7 w-full text-xs"
                  >
                    Open CSV
                  </Button>
                </div>
              ) : (
                datasets.map((ds) => (
                  <div
                    key={ds.id}
                    className="rounded-md border border-border bg-background p-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setQuery(`SELECT *\nFROM ${ds.tableName}\nLIMIT 100;`)}
                      className="flex w-full items-center justify-between text-left font-medium text-foreground hover:text-primary"
                      title="Click to load SELECT * query"
                    >
                      <span className="truncate font-mono">{ds.tableName}</span>
                      <span className="ml-1 shrink-0 text-[10px] text-muted-foreground">
                        {ds.rowCount.toLocaleString()} rows
                      </span>
                    </button>
                    <div className="mt-1.5 space-y-0.5 border-t border-border/60 pt-1.5">
                      {ds.columns.map((col) => (
                        <div
                          key={col.name}
                          className="flex items-center justify-between gap-1 text-[11px]"
                        >
                          <span className="truncate text-foreground/90">{col.name}</span>
                          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                            {col.dataType}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {sideTab === "history" && (
            <div className="space-y-1.5">
              {history.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="text-[11px] text-muted-foreground hover:text-destructive"
                  >
                    Clear history
                  </button>
                </div>
              )}
              {history.length === 0 ? (
                <p className="p-3 text-center text-xs text-muted-foreground">No query history yet.</p>
              ) : (
                history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setQuery(item.query)}
                    className="w-full rounded-md border border-border bg-background p-2 text-left text-xs transition-colors hover:border-primary/40"
                  >
                    <div className="line-clamp-2 font-mono text-[11px] text-foreground">
                      {item.query}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                      {item.error ? (
                        <span className="text-destructive">Error</span>
                      ) : (
                        <span>
                          {item.rowCount} rows · {item.executionTimeMs} ms
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {sideTab === "saved" && (
            <div className="space-y-1.5">
              {savedQueries.length === 0 ? (
                <p className="p-3 text-center text-xs text-muted-foreground">No saved queries yet.</p>
              ) : (
                savedQueries.map((sq) => (
                  <div
                    key={sq.id}
                    className="group flex items-start justify-between gap-1 rounded-md border border-border bg-background p-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setQuery(sq.query)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate font-medium text-foreground group-hover:text-primary">
                        {sq.name}
                      </div>
                      <div className="mt-0.5 line-clamp-2 font-mono text-[10px] text-muted-foreground">
                        {sq.query}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedQuery(sq.id)}
                      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                      title="Delete saved query"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Main SQL Editor + Results Split */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border bg-muted/20 px-3">
          <div className="flex items-center gap-2">
            {!isExecuting ? (
              <Button
                variant="default"
                size="sm"
                onClick={() => void runQuery()}
                className="h-7 gap-1.5 text-xs"
              >
                <Play className="h-3.5 w-3.5" />
                Run Query (Ctrl+Enter)
              </Button>
            ) : (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => void cancelActiveQuery()}
                className="h-7 gap-1.5 text-xs"
              >
                <Square className="h-3.5 w-3.5" />
                Cancel
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSaveOpen((v) => !v)}
              className="h-7 gap-1.5 text-xs"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Save
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void exportResultsCsv()}
              disabled={isExporting || !query.trim()}
              className="h-7 gap-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              {isExporting ? "Exporting..." : "Export CSV"}
            </Button>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Max rows:</span>
            <select
              value={maxRows}
              onChange={(e) => setMaxRows(Number(e.target.value))}
              className="h-7 rounded border border-input bg-background px-2 text-xs text-foreground"
            >
              {[100, 500, 1000, 5000].map((limit) => (
                <option key={limit} value={limit}>
                  {limit.toLocaleString()}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Save Query Inline Bar */}
        {isSaveOpen && (
          <form
            onSubmit={handleSaveSubmit}
            className="flex shrink-0 items-center gap-2 border-b border-border bg-muted/30 px-3 py-1.5"
          >
            <Input
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Query name (e.g. Monthly Expenses)..."
              className="h-7 max-w-xs text-xs"
              autoFocus
            />
            <Button type="submit" size="sm" className="h-7 text-xs">
              Save Query
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsSaveOpen(false)}
              className="h-7 text-xs"
            >
              Cancel
            </Button>
          </form>
        )}

        {/* SQL Editor Pane */}
        <div className="h-52 shrink-0 border-b border-border">
          <SqlCodeEditor
            value={query}
            onChange={setQuery}
            onRun={() => void runQuery()}
          />
        </div>

        {/* Error Banner */}
        {error && (
          <div className="flex shrink-0 items-start justify-between gap-2 border-b border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <pre className="whitespace-pre-wrap font-mono text-xs">{error}</pre>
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

        {/* Results Status Bar */}
        <div className="flex h-8 shrink-0 items-center justify-between border-b border-border bg-muted/20 px-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">Results</span>
            {result && (
              <>
                <Badge variant="secondary" className="font-mono text-[10px]">
                  {result.rowCount.toLocaleString()} rows{result.hasMore ? "+" : ""}
                </Badge>
                <span>{result.columns.length} columns</span>
              </>
            )}
          </div>
          {result && (
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              <Clock className="h-3 w-3" />
              <span>{result.executionTimeMs} ms</span>
              {result.hasMore && (
                <span className="ml-2 text-amber-600 dark:text-amber-400">
                  (Truncated at {maxRows.toLocaleString()} rows)
                </span>
              )}
            </div>
          )}
        </div>

        {/* Results Table */}
        <div className="min-h-0 flex-1">
          {result ? (
            <CsvDataTable
              columns={result.columns}
              rows={result.rows}
              isLoading={isExecuting}
              emptyMessage="Query returned 0 rows"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              {isExecuting ? "Executing query..." : "Run a SQL query to see results"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
