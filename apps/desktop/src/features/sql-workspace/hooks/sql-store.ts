import { create } from "zustand";
import type { QueryResult } from "../../csv-viewer/types.js";
import type { SavedQuery, SqlHistoryEntry } from "../types.js";

const SAVED_QUERIES_KEY = "pagewrite:sql:saved-queries";
const HISTORY_KEY = "pagewrite:sql:history";

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

interface SqlWorkspaceState {
  query: string;
  maxRows: number;
  isExecuting: boolean;
  activeQueryId: string | null;
  result: QueryResult | null;
  error: string | null;
  history: SqlHistoryEntry[];
  savedQueries: SavedQuery[];

  setQuery: (query: string) => void;
  setMaxRows: (maxRows: number) => void;
  setIsExecuting: (isExecuting: boolean, queryId?: string | null) => void;
  setResult: (result: QueryResult | null) => void;
  setError: (error: string | null) => void;
  addHistoryEntry: (entry: SqlHistoryEntry) => void;
  clearHistory: () => void;
  saveQuery: (name: string, query: string) => void;
  deleteSavedQuery: (id: string) => void;
}

export const useSqlStore = create<SqlWorkspaceState>((set) => ({
  query: "SELECT 1 AS ready;",
  maxRows: 1000,
  isExecuting: false,
  activeQueryId: null,
  result: null,
  error: null,
  history: loadJson<SqlHistoryEntry[]>(HISTORY_KEY, []),
  savedQueries: loadJson<SavedQuery[]>(SAVED_QUERIES_KEY, []),

  setQuery: (query) => set({ query }),
  setMaxRows: (maxRows) => set({ maxRows }),
  setIsExecuting: (isExecuting, activeQueryId = null) => set({ isExecuting, activeQueryId }),
  setResult: (result) => set({ result, error: null }),
  setError: (error) => set({ error }),

  addHistoryEntry: (entry) =>
    set((state) => {
      const next = [entry, ...state.history].slice(0, 50);
      saveJson(HISTORY_KEY, next);
      return { history: next };
    }),

  clearHistory: () => {
    saveJson(HISTORY_KEY, []);
    set({ history: [] });
  },

  saveQuery: (name, query) =>
    set((state) => {
      const item: SavedQuery = {
        id: `sq_${Date.now()}`,
        name: name.trim(),
        query,
        createdAt: Date.now(),
      };
      const next = [item, ...state.savedQueries];
      saveJson(SAVED_QUERIES_KEY, next);
      return { savedQueries: next };
    }),

  deleteSavedQuery: (id) =>
    set((state) => {
      const next = state.savedQueries.filter((q) => q.id !== id);
      saveJson(SAVED_QUERIES_KEY, next);
      return { savedQueries: next };
    }),
}));
