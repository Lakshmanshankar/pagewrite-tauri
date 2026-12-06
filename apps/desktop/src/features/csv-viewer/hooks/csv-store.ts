import { create } from "zustand";
import type { DatasetInfo, FilterSpec, SortSpec } from "../types.js";

interface CsvViewerState {
  datasets: DatasetInfo[];
  activeDatasetId: string | null;
  pageIndex: number;
  pageSize: number;
  sort: SortSpec | null;
  filters: FilterSpec[];
  columnWidths: Record<string, number>;
  showSchema: boolean;
  isOpening: boolean;
  error: string | null;

  setDatasets: (datasets: DatasetInfo[]) => void;
  upsertDataset: (dataset: DatasetInfo) => void;
  removeDataset: (datasetId: string) => void;
  setActiveDatasetId: (datasetId: string | null) => void;
  setPageIndex: (pageIndex: number) => void;
  setPageSize: (pageSize: number) => void;
  setSort: (sort: SortSpec | null) => void;
  toggleSort: (column: string) => void;
  addFilter: (filter: FilterSpec) => void;
  removeFilter: (index: number) => void;
  clearFilters: () => void;
  setColumnWidth: (columnKey: string, width: number) => void;
  setShowSchema: (show: boolean) => void;
  setIsOpening: (isOpening: boolean) => void;
  setError: (error: string | null) => void;
}

export const useCsvStore = create<CsvViewerState>((set) => ({
  datasets: [],
  activeDatasetId: null,
  pageIndex: 0,
  pageSize: 100,
  sort: null,
  filters: [],
  columnWidths: {},
  showSchema: false,
  isOpening: false,
  error: null,

  setDatasets: (datasets) =>
    set((state) => {
      const stillExists = datasets.some((d) => d.id === state.activeDatasetId);
      return {
        datasets,
        activeDatasetId: stillExists ? state.activeDatasetId : (datasets[0]?.id ?? null),
      };
    }),

  upsertDataset: (dataset) =>
    set((state) => {
      const exists = state.datasets.some((d) => d.id === dataset.id);
      const next = exists
        ? state.datasets.map((d) => (d.id === dataset.id ? dataset : d))
        : [...state.datasets, dataset];
      return {
        datasets: next,
        activeDatasetId: dataset.id,
        pageIndex: 0,
        sort: null,
        filters: [],
        error: null,
      };
    }),

  removeDataset: (datasetId) =>
    set((state) => {
      const next = state.datasets.filter((d) => d.id !== datasetId);
      const nextActive =
        state.activeDatasetId === datasetId ? (next[next.length - 1]?.id ?? null) : state.activeDatasetId;
      return {
        datasets: next,
        activeDatasetId: nextActive,
        pageIndex: 0,
        sort: null,
        filters: [],
      };
    }),

  setActiveDatasetId: (activeDatasetId) =>
    set({
      activeDatasetId,
      pageIndex: 0,
      sort: null,
      filters: [],
      error: null,
    }),

  setPageIndex: (pageIndex) => set({ pageIndex: Math.max(0, pageIndex) }),
  setPageSize: (pageSize) => set({ pageSize, pageIndex: 0 }),
  setSort: (sort) => set({ sort, pageIndex: 0 }),

  toggleSort: (column) =>
    set((state) => {
      if (state.sort?.column !== column) {
        return { sort: { column, direction: "asc" }, pageIndex: 0 };
      }
      if (state.sort.direction === "asc") {
        return { sort: { column, direction: "desc" }, pageIndex: 0 };
      }
      return { sort: null, pageIndex: 0 };
    }),

  addFilter: (filter) =>
    set((state) => ({
      filters: [...state.filters, filter],
      pageIndex: 0,
    })),

  removeFilter: (index) =>
    set((state) => ({
      filters: state.filters.filter((_, idx) => idx !== index),
      pageIndex: 0,
    })),

  clearFilters: () => set({ filters: [], pageIndex: 0 }),

  setColumnWidth: (columnKey, width) =>
    set((state) => ({
      columnWidths: {
        ...state.columnWidths,
        [columnKey]: Math.max(80, Math.min(600, width)),
      },
    })),

  setShowSchema: (showSchema) => set({ showSchema }),
  setIsOpening: (isOpening) => set({ isOpening }),
  setError: (error) => set({ error }),
}));
