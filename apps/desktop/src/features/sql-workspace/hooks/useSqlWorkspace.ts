import * as React from "react";
import { usePlatform } from "../../../providers/PlatformProvider.js";
import { analyticsApi } from "../../csv-viewer/api/analyticsApi.js";
import { useSqlStore } from "./sql-store.js";

export function useSqlWorkspace() {
  const { dialog } = usePlatform();
  const {
    query,
    maxRows,
    isExecuting,
    activeQueryId,
    result,
    error,
    history,
    savedQueries,
    setQuery,
    setMaxRows,
    setIsExecuting,
    setResult,
    setError,
    addHistoryEntry,
    clearHistory,
    saveQuery,
    deleteSavedQuery,
  } = useSqlStore();

  const [isExporting, setIsExporting] = React.useState(false);

  const runQuery = React.useCallback(
    async (overrideSql?: string) => {
      const sqlToRun = (overrideSql ?? query).trim();
      if (!sqlToRun) {
        setError("Enter a SQL query to execute.");
        return;
      }

      const qid = `ui_q_${Date.now()}`;
      setIsExecuting(true, qid);
      setError(null);

      try {
        const res = await analyticsApi.executeSql(sqlToRun, maxRows, qid);
        setResult(res);
        addHistoryEntry({
          id: qid,
          query: sqlToRun,
          executedAt: Date.now(),
          executionTimeMs: res.executionTimeMs,
          rowCount: res.rowCount,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        addHistoryEntry({
          id: qid,
          query: sqlToRun,
          executedAt: Date.now(),
          executionTimeMs: 0,
          rowCount: 0,
          error: message,
        });
      } finally {
        setIsExecuting(false, null);
      }
    },
    [query, maxRows, setIsExecuting, setError, setResult, addHistoryEntry],
  );

  const cancelActiveQuery = React.useCallback(async () => {
    if (!activeQueryId) return;
    try {
      await analyticsApi.cancelQuery(activeQueryId);
    } catch {
      // Ignore cancel errors if query already completed
    }
  }, [activeQueryId]);

  const exportResultsCsv = React.useCallback(async () => {
    const sqlToExport = query.trim();
    if (!sqlToExport) return null;

    const outputPath = await dialog.saveFileDialog("Export Query Results as CSV", "query_results.csv");
    if (!outputPath) return null;

    setIsExporting(true);
    try {
      const count = await analyticsApi.exportQueryCsv(sqlToExport, outputPath);
      return count;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(`Export failed: ${message}`);
      return null;
    } finally {
      setIsExporting(false);
    }
  }, [query, dialog, setError]);

  return {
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
  };
}
