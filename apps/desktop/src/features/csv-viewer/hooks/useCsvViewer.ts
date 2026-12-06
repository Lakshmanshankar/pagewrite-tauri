import { keepPreviousData, useQuery } from "@tanstack/react-query";
import * as React from "react";
import { usePlatform } from "../../../providers/PlatformProvider.js";
import { analyticsApi } from "../api/analyticsApi.js";
import { useCsvStore } from "./csv-store.js";

export function useCsvViewer() {
  const { dialog, capabilities } = usePlatform();
  const {
    datasets,
    activeDatasetId,
    pageIndex,
    pageSize,
    sort,
    filters,
    isOpening,
    error,
    setDatasets,
    upsertDataset,
    removeDataset,
    setActiveDatasetId,
    setIsOpening,
    setError,
  } = useCsvStore();

  const activeDataset = React.useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) ?? null,
    [datasets, activeDatasetId],
  );

  // Sync registered datasets from DuckDB backend on mount
  React.useEffect(() => {
    if (!capabilities.isDesktop) return;
    let mounted = true;
    void analyticsApi
      .listDatasets()
      .then((list) => {
        if (mounted) {
          setDatasets(list);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [capabilities.isDesktop, setDatasets]);

  const openCsvPath = React.useCallback(
    async (filePath: string) => {
      setIsOpening(true);
      setError(null);
      try {
        const dataset = await analyticsApi.openCsv(filePath);
        upsertDataset(dataset);
        return dataset;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        return null;
      } finally {
        setIsOpening(false);
      }
    },
    [setIsOpening, setError, upsertDataset],
  );

  const openCsvPicker = React.useCallback(async () => {
    const selected = await dialog.selectFile("Open CSV File", [
      { name: "CSV / TSV Files", extensions: ["csv", "tsv", "txt"] },
    ]);
    if (!selected) return null;
    return openCsvPath(selected);
  }, [dialog, openCsvPath]);

  const closeDataset = React.useCallback(
    async (datasetId: string) => {
      try {
        await analyticsApi.closeDataset(datasetId);
        removeDataset(datasetId);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
      }
    },
    [removeDataset, setError],
  );

  const rowsQuery = useQuery({
    queryKey: ["csv-rows", activeDatasetId, pageIndex, pageSize, sort, filters],
    queryFn: async () => {
      if (!activeDatasetId) return null;
      return analyticsApi.getDatasetRows(activeDatasetId, {
        offset: pageIndex * pageSize,
        limit: pageSize,
        sort,
        filters,
      });
    },
    enabled: Boolean(activeDatasetId) && capabilities.isDesktop,
    placeholderData: keepPreviousData,
  });

  return {
    datasets,
    activeDataset,
    activeDatasetId,
    setActiveDatasetId,
    isOpening,
    error: error ?? (rowsQuery.error ? String(rowsQuery.error) : null),
    queryResult: rowsQuery.data ?? null,
    isLoadingRows: rowsQuery.isLoading,
    isFetchingRows: rowsQuery.isFetching,
    openCsvPath,
    openCsvPicker,
    closeDataset,
    refetchRows: rowsQuery.refetch,
  };
}
